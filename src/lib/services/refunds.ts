import { prisma } from "@/lib/db";
import { RefundReason } from "@prisma/client";
import { createRefund as stripeRefund } from "@/lib/stripe/refunds";
import { createLedgerEntry } from "./ledger";
import { updateEventTotals } from "./events";

interface RefundParams {
  contributionId: string;
  amountCents: number;
  reason: RefundReason;
  reasonNote?: string;
  processedBy?: string;
}

export async function processRefund({
  contributionId,
  amountCents,
  reason,
  reasonNote,
  processedBy,
}: RefundParams) {
  const contribution = await prisma.contribution.findUnique({
    where: { id: contributionId },
    include: { refunds: true },
  });

  if (!contribution) throw new Error("Contribution not found");

  const refundableStatuses = ["PAID", "PENDING_RELEASE", "PARTIALLY_REFUNDED"];
  if (!refundableStatuses.includes(contribution.status)) {
    throw new Error(`Cannot refund contribution in status: ${contribution.status}`);
  }

  const remainingRefundable = contribution.amountCents - contribution.amountRefundedCents;
  if (amountCents > remainingRefundable) {
    throw new Error(
      `Refund amount (${amountCents}) exceeds remaining refundable amount (${remainingRefundable})`
    );
  }

  if (amountCents <= 0) throw new Error("Refund amount must be positive");

  // Calculate proportional platform fee refund
  const feeRatio = contribution.platformFeeCents / contribution.amountCents;
  const platformFeeRefundCents = Math.round(amountCents * feeRatio);

  let stripeRefundId: string | undefined;

  // Process Stripe refund if we have a payment intent
  if (contribution.stripePaymentIntentId) {
    const refund = await stripeRefund(contribution.stripePaymentIntentId, amountCents);
    stripeRefundId = refund.id;
  }

  const isFullRefund = amountCents === remainingRefundable;

  const result = await prisma.$transaction(async (tx) => {
    const refundRecord = await tx.contributionRefund.create({
      data: {
        contributionId,
        amountCents,
        platformFeeRefundCents,
        reason,
        reasonNote,
        stripeRefundId,
        status: "completed",
        processedBy,
      },
    });

    await tx.contribution.update({
      where: { id: contributionId },
      data: {
        amountRefundedCents: { increment: amountCents },
        platformFeeRefundedCents: { increment: platformFeeRefundCents },
        status: isFullRefund ? "FULLY_REFUNDED" : "PARTIALLY_REFUNDED",
      },
    });

    return refundRecord;
  });

  const entryType = isFullRefund ? "REFUND_COMPLETED" : "PARTIAL_REFUND_COMPLETED";
  await createLedgerEntry({
    eventId: contribution.eventId,
    contributionId: contribution.id,
    entryType,
    amountCents: -amountCents,
    description: `${isFullRefund ? "Full" : "Partial"} refund of ${amountCents} cents — ${reason}`,
    metadata: { refundId: result.id, reason, stripeRefundId },
  });

  await updateEventTotals(contribution.eventId);

  return result;
}

export async function processBatchRefundsForEvent(eventId: string, reason: RefundReason) {
  const contributions = await prisma.contribution.findMany({
    where: {
      eventId,
      status: { in: ["PAID", "PENDING_RELEASE"] },
    },
  });

  const results = [];
  for (const contribution of contributions) {
    const remainingRefundable = contribution.amountCents - contribution.amountRefundedCents;
    if (remainingRefundable > 0) {
      const result = await processRefund({
        contributionId: contribution.id,
        amountCents: remainingRefundable,
        reason,
      });
      results.push(result);
    }
  }

  return results;
}
