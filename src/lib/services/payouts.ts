import { prisma } from "@/lib/db";
import { createTransfer } from "@/lib/stripe/connect";
import { createLedgerEntry } from "./ledger";
import { getEventFinancials } from "./ledger";

export async function checkPayoutEligibility(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      organizerProfile: true,
      eventGoal: true,
    },
  });

  if (!event) return { eligible: false, reason: "Event not found" };
  if (!event.organizerProfile.stripeAccountId) {
    return { eligible: false, reason: "Organizer has no connected Stripe account" };
  }
  if (!event.organizerProfile.payoutsEnabled) {
    return { eligible: false, reason: "Organizer payouts not enabled" };
  }
  if (!event.organizerProfile.verified) {
    return { eligible: false, reason: "Organizer not verified" };
  }

  // Check release rule
  switch (event.releaseRule) {
    case "RELEASE_WHEN_GOAL_HIT":
      if (!event.eventGoal?.goalReachedAt) {
        return { eligible: false, reason: "Funding goal not yet reached" };
      }
      break;
    case "RELEASE_ON_DATE":
      if (event.releaseDate && new Date() < event.releaseDate) {
        return { eligible: false, reason: "Release date not yet reached" };
      }
      break;
    case "RELEASE_AFTER_ADMIN_APPROVAL":
      // Check if there's an approved payout already
      const approvedPayout = await prisma.payoutRelease.findFirst({
        where: { eventId, status: { in: ["ELIGIBLE", "SCHEDULED", "PAID"] } },
      });
      if (!approvedPayout) {
        return { eligible: false, reason: "Awaiting admin approval" };
      }
      break;
    case "RELEASE_AFTER_EVENT_COMPLETED":
      if (event.status !== "COMPLETED") {
        return { eligible: false, reason: "Event not yet completed" };
      }
      break;
  }

  const financials = await getEventFinancials(eventId);
  if (!financials || financials.availableToRelease <= 0) {
    return { eligible: false, reason: "No funds available to release" };
  }

  return {
    eligible: true,
    amountCents: financials.availableToRelease,
    stripeAccountId: event.organizerProfile.stripeAccountId,
  };
}

export async function releasePayout(eventId: string, approvedBy?: string) {
  const eligibility = await checkPayoutEligibility(eventId);

  if (!eligibility.eligible) {
    throw new Error(eligibility.reason || "Payout not eligible");
  }

  const { amountCents, stripeAccountId } = eligibility as {
    eligible: true;
    amountCents: number;
    stripeAccountId: string;
  };

  // Create payout record
  const payout = await prisma.payoutRelease.create({
    data: {
      eventId,
      amountCents,
      status: "SCHEDULED",
      approvedBy,
    },
  });

  try {
    const transfer = await createTransfer(amountCents, stripeAccountId, eventId);

    await prisma.payoutRelease.update({
      where: { id: payout.id },
      data: {
        stripeTransferId: transfer.id,
        status: "PAID",
        releasedAt: new Date(),
      },
    });

    await createLedgerEntry({
      eventId,
      entryType: "PAYOUT_SENT",
      amountCents: -amountCents,
      description: `Payout of ${amountCents} cents sent to organizer`,
      metadata: { payoutId: payout.id, transferId: transfer.id },
    });

    await prisma.event.update({
      where: { id: eventId },
      data: { status: "RELEASED" },
    });

    return payout;
  } catch (error) {
    await prisma.payoutRelease.update({
      where: { id: payout.id },
      data: {
        status: "FAILED",
        failedAt: new Date(),
        failureReason: error instanceof Error ? error.message : "Unknown error",
      },
    });

    await createLedgerEntry({
      eventId,
      entryType: "PAYOUT_FAILED",
      amountCents: 0,
      description: `Payout of ${amountCents} cents failed`,
      metadata: { payoutId: payout.id, error: error instanceof Error ? error.message : "Unknown" },
    });

    throw error;
  }
}

export async function adminApprovePayout(eventId: string, adminId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new Error("Event not found");

  const payout = await prisma.payoutRelease.create({
    data: {
      eventId,
      amountCents: 0, // Will be calculated on actual release
      status: "ELIGIBLE",
      approvedBy: adminId,
    },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      action: "APPROVE_PAYOUT",
      targetType: "event",
      targetId: eventId,
      details: { payoutId: payout.id },
    },
  });

  return payout;
}
