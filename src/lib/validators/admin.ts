import { z } from "zod";

export const refundSchema = z.object({
  contributionId: z.string().min(1),
  amountCents: z.number().int().min(1, "Refund amount must be at least 1 cent"),
  reason: z.enum([
    "GOAL_NOT_REACHED",
    "ORGANIZER_CANCELED",
    "DUPLICATE_CONTRIBUTION",
    "REDUCED_SCOPE",
    "GOODWILL_ADJUSTMENT",
    "ADMIN_APPROVED",
    "OTHER",
  ]),
  reasonNote: z.string().max(500).optional(),
});

export const payoutReleaseSchema = z.object({
  eventId: z.string().min(1),
});

export type RefundInput = z.infer<typeof refundSchema>;
export type PayoutReleaseInput = z.infer<typeof payoutReleaseSchema>;
