import { z } from "zod";

export const createEventSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(120),
  description: z.string().min(20, "Description must be at least 20 characters"),
  category: z.string().min(1, "Category is required"),
  targetAmount: z.number().min(1, "Goal must be at least $1").max(1000000),
  minimumViableAmount: z.number().min(0).optional(),
  deadline: z.string().refine((d) => new Date(d) > new Date(), "Deadline must be in the future"),
  eventDate: z.string().optional(),
  releaseRule: z.enum([
    "RELEASE_WHEN_GOAL_HIT",
    "RELEASE_ON_DATE",
    "RELEASE_AFTER_ADMIN_APPROVAL",
    "RELEASE_AFTER_EVENT_COMPLETED",
  ]).default("RELEASE_WHEN_GOAL_HIT"),
  releaseDate: z.string().optional(),
  coverImage: z.string().url().optional().or(z.literal("")),
});

export const contributeSchema = z.object({
  amount: z.number().min(1, "Minimum contribution is $1").max(100000),
  name: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  anonymous: z.boolean().default(false),
  message: z.string().max(500).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type ContributeInput = z.infer<typeof contributeSchema>;
