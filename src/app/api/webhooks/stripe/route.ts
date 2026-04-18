import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe/client";
import { prisma } from "@/lib/db";
import { markContributionPaid } from "@/lib/services/contributions";
import { createLedgerEntry } from "@/lib/services/ledger";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: Request) {
  const body = await req.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Idempotency check
  const existingLog = await prisma.walletLedgerEntry.findFirst({
    where: { metadata: { path: ["stripeEventId"], equals: event.id } },
  });
  if (existingLog) {
    return NextResponse.json({ received: true, deduplicated: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const contributionId = session.metadata?.contributionId;
        const paymentIntentId = session.payment_intent as string;

        if (contributionId && paymentIntentId) {
          await markContributionPaid(contributionId, paymentIntentId);
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const contribution = await prisma.contribution.findFirst({
          where: { stripePaymentIntentId: pi.id },
        });
        if (contribution) {
          await prisma.contribution.update({
            where: { id: contribution.id },
            data: { status: "FAILED" },
          });
        }
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        console.log("Charge refunded:", charge.id);
        break;
      }

      case "charge.dispute.created": {
        const dispute = event.data.object as Stripe.Dispute;
        const chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
        if (chargeId) {
          const charge = await stripe.charges.retrieve(chargeId);
          const pi = charge.payment_intent as string;
          const contribution = await prisma.contribution.findFirst({
            where: { stripePaymentIntentId: pi },
          });

          if (contribution) {
            await prisma.contribution.update({
              where: { id: contribution.id },
              data: { status: "DISPUTED" },
            });

            await prisma.disputeCase.create({
              data: {
                eventId: contribution.eventId,
                contributionId: contribution.id,
                stripeDisputeId: dispute.id,
                amountCents: dispute.amount,
                reason: dispute.reason ?? "unknown",
                status: "OPEN",
              },
            });

            await createLedgerEntry({
              eventId: contribution.eventId,
              contributionId: contribution.id,
              entryType: "DISPUTE_OPENED",
              amountCents: -dispute.amount,
              description: `Dispute opened for ${dispute.amount} cents`,
              metadata: { stripeEventId: event.id, disputeId: dispute.id },
            });
          }
        }
        break;
      }

      case "charge.dispute.closed": {
        const dispute = event.data.object as Stripe.Dispute;
        const disputeCase = await prisma.disputeCase.findFirst({
          where: { stripeDisputeId: dispute.id },
        });
        if (disputeCase) {
          const won = dispute.status === "won";
          await prisma.disputeCase.update({
            where: { id: disputeCase.id },
            data: {
              status: won ? "RESOLVED_WON" : "RESOLVED_LOST",
              resolvedAt: new Date(),
            },
          });

          if (won) {
            await createLedgerEntry({
              eventId: disputeCase.eventId,
              contributionId: disputeCase.contributionId ?? undefined,
              entryType: "DISPUTE_CLOSED",
              amountCents: dispute.amount,
              description: `Dispute won — ${dispute.amount} cents restored`,
              metadata: { stripeEventId: event.id },
            });
          }
        }
        break;
      }

      case "account.updated": {
        const account = event.data.object as Stripe.Account;
        await prisma.organizerProfile.updateMany({
          where: { stripeAccountId: account.id },
          data: {
            stripeOnboardingComplete: account.details_submitted ?? false,
            payoutsEnabled: account.payouts_enabled ?? false,
          },
        });
        break;
      }

      default:
        console.log(`Unhandled webhook event type: ${event.type}`);
    }
  } catch (err) {
    console.error(`Error processing webhook ${event.type}:`, err);
    return NextResponse.json({ error: "Webhook handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
