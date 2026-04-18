import { prisma } from "@/lib/db";
import { nanoid } from "nanoid";
import { createCheckoutSession } from "@/lib/stripe/checkout";
import { createLedgerEntry } from "./ledger";
import { updateEventTotals } from "./events";
import { calculatePlatformFee, decimalToCents } from "@/lib/utils";

interface CreateContributionParams {
  eventId: string;
  amountDollars: number;
  userId?: string;
  contributorName?: string;
  contributorEmail?: string;
  anonymous?: boolean;
  message?: string;
}

export async function initiateContribution({
  eventId,
  amountDollars,
  userId,
  contributorName,
  contributorEmail,
  anonymous = false,
  message,
}: CreateContributionParams) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, title: true, slug: true, status: true, platformFeeBps: true },
  });

  if (!event) throw new Error("Event not found");
  if (event.status !== "LIVE") throw new Error("Event is not accepting contributions");

  const amountCents = decimalToCents(amountDollars);
  const platformFeeCents = calculatePlatformFee(amountCents, event.platformFeeBps);
  const idempotencyKey = nanoid();

  const contribution = await prisma.contribution.create({
    data: {
      eventId,
      userId,
      contributorName: anonymous ? null : contributorName,
      contributorEmail: contributorEmail,
      anonymous,
      message,
      amountCents,
      platformFeeCents,
      netAllocatedCents: amountCents - platformFeeCents,
      idempotencyKey,
      status: "INITIATED",
    },
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const session = await createCheckoutSession({
    eventId,
    eventTitle: event.title,
    amountCents,
    contributorEmail,
    idempotencyKey,
    successUrl: `${baseUrl}/events/${event.slug}/success?contribution=${contribution.id}`,
    cancelUrl: `${baseUrl}/events/${event.slug}`,
    metadata: {
      contributionId: contribution.id,
      eventId,
    },
  });

  await prisma.contribution.update({
    where: { id: contribution.id },
    data: { stripeCheckoutSessionId: session.id },
  });

  return { checkoutUrl: session.url, contributionId: contribution.id };
}

export async function markContributionPaid(
  contributionId: string,
  stripePaymentIntentId: string,
) {
  const contribution = await prisma.contribution.findUnique({
    where: { id: contributionId },
  });

  if (!contribution || contribution.status !== "INITIATED") return;

  await prisma.$transaction(async (tx) => {
    await tx.contribution.update({
      where: { id: contributionId },
      data: {
        status: "PAID",
        stripePaymentIntentId,
      },
    });

    await createLedgerEntry({
      eventId: contribution.eventId,
      contributionId: contribution.id,
      entryType: "CONTRIBUTION_PAID",
      amountCents: contribution.amountCents,
      description: `Contribution of ${contribution.amountCents} cents received`,
    });

    await createLedgerEntry({
      eventId: contribution.eventId,
      contributionId: contribution.id,
      entryType: "PLATFORM_FEE_RESERVED",
      amountCents: -contribution.platformFeeCents,
      description: `Platform fee of ${contribution.platformFeeCents} cents reserved`,
    });
  });

  await updateEventTotals(contribution.eventId);
}

export async function getContribution(id: string) {
  return prisma.contribution.findUnique({
    where: { id },
    include: {
      event: { select: { title: true, slug: true } },
      refunds: true,
    },
  });
}

export async function getEventContributions(eventId: string) {
  return prisma.contribution.findMany({
    where: { eventId },
    include: { refunds: true },
    orderBy: { createdAt: "desc" },
  });
}
