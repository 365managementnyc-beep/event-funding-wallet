import { prisma } from "@/lib/db";
import { processBatchRefundsForEvent } from "./refunds";
import { createLedgerEntry } from "./ledger";

/**
 * Check all live events for deadline expiry and goal status.
 * Call this from a cron job.
 */
export async function checkDeadlines() {
  const now = new Date();

  // Find events past deadline that are still live
  const expiredEvents = await prisma.event.findMany({
    where: {
      status: "LIVE",
      deadline: { lte: now },
    },
    include: { eventGoal: true },
  });

  const results = [];

  for (const event of expiredEvents) {
    if (event.totalRaisedCents >= event.targetAmount) {
      // Goal reached — mark as funded
      await prisma.event.update({
        where: { id: event.id },
        data: { status: "FUNDED" },
      });
      results.push({ eventId: event.id, action: "marked_funded" });
    } else if (
      event.minimumViableAmount &&
      event.totalRaisedCents >= event.minimumViableAmount
    ) {
      // Minimum viable reached — mark as funded
      await prisma.event.update({
        where: { id: event.id },
        data: { status: "FUNDED" },
      });
      results.push({ eventId: event.id, action: "marked_funded_minimum_viable" });
    } else {
      // Goal not reached — mark as failed and refund
      await prisma.event.update({
        where: { id: event.id },
        data: { status: "FAILED" },
      });

      await createLedgerEntry({
        eventId: event.id,
        entryType: "REFUND_CREATED",
        amountCents: 0,
        description: "Event failed — batch refunds initiated",
      });

      await processBatchRefundsForEvent(event.id, "GOAL_NOT_REACHED");
      results.push({ eventId: event.id, action: "marked_failed_refunds_initiated" });
    }
  }

  return results;
}

/**
 * Check if an event's goal has been reached and update status.
 */
export async function checkGoalReached(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { eventGoal: true },
  });

  if (!event || event.status !== "LIVE") return false;

  if (event.totalRaisedCents >= event.targetAmount) {
    await prisma.event.update({
      where: { id: eventId },
      data: { status: "FUNDED" },
    });

    if (event.eventGoal && !event.eventGoal.goalReachedAt) {
      await prisma.eventGoal.update({
        where: { eventId },
        data: { goalReachedAt: new Date() },
      });
    }

    return true;
  }

  return false;
}

/**
 * Cancel an event and refund all contributors.
 */
export async function cancelEvent(eventId: string, adminId?: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new Error("Event not found");

  const cancelableStatuses = ["DRAFT", "LIVE", "FUNDED"];
  if (!cancelableStatuses.includes(event.status)) {
    throw new Error(`Cannot cancel event in status: ${event.status}`);
  }

  await prisma.event.update({
    where: { id: eventId },
    data: { status: "CANCELED" },
  });

  if (event.status !== "DRAFT") {
    await processBatchRefundsForEvent(eventId, "ORGANIZER_CANCELED");
  }

  if (adminId) {
    await prisma.adminActionLog.create({
      data: {
        adminId,
        action: "CANCEL_EVENT",
        targetType: "event",
        targetId: eventId,
      },
    });
  }
}
