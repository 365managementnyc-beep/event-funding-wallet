import { prisma } from "@/lib/db";
import { LedgerEntryType } from "@prisma/client";

export async function createLedgerEntry({
  eventId,
  contributionId,
  entryType,
  amountCents,
  description,
  metadata,
}: {
  eventId: string;
  contributionId?: string;
  entryType: LedgerEntryType;
  amountCents: number;
  description: string;
  metadata?: Record<string, unknown>;
}) {
  // Get current balance for this event
  const lastEntry = await prisma.walletLedgerEntry.findFirst({
    where: { eventId },
    orderBy: { createdAt: "desc" },
  });

  const currentBalance = lastEntry?.balanceAfter ?? 0;
  const newBalance = currentBalance + amountCents;

  return prisma.walletLedgerEntry.create({
    data: {
      eventId,
      contributionId,
      entryType,
      amountCents,
      balanceAfter: newBalance,
      description,
      metadata: (metadata as any) ?? undefined,
    },
  });
}

export async function getEventBalance(eventId: string): Promise<number> {
  const lastEntry = await prisma.walletLedgerEntry.findFirst({
    where: { eventId },
    orderBy: { createdAt: "desc" },
  });
  return lastEntry?.balanceAfter ?? 0;
}

export async function getEventLedger(eventId: string) {
  return prisma.walletLedgerEntry.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
  });
}

export async function getEventFinancials(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      contributions: {
        where: { status: { in: ["PAID", "PENDING_RELEASE", "PARTIALLY_REFUNDED"] } },
      },
      payoutReleases: {
        where: { status: "PAID" },
      },
    },
  });

  if (!event) return null;

  const totalRaised = event.contributions.reduce((sum, c) => sum + c.amountCents, 0);
  const totalRefunded = event.contributions.reduce((sum, c) => sum + c.amountRefundedCents, 0);
  const totalPlatformFees = event.contributions.reduce((sum, c) => sum + c.platformFeeCents, 0);
  const totalPlatformFeesRefunded = event.contributions.reduce((sum, c) => sum + c.platformFeeRefundedCents, 0);
  const totalReleased = event.payoutReleases.reduce((sum, p) => sum + p.amountCents, 0);

  const pendingContributions = totalRaised - totalRefunded - totalReleased;
  const availableToRelease = Math.max(0, totalRaised - totalRefunded - totalPlatformFees + totalPlatformFeesRefunded - totalReleased);

  return {
    totalRaised,
    totalRefunded,
    totalPlatformFees,
    totalPlatformFeesRefunded,
    totalReleased,
    pendingContributions,
    availableToRelease,
    netRevenue: totalPlatformFees - totalPlatformFeesRefunded,
  };
}
