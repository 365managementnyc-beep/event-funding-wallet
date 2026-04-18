"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createEventSchema, type CreateEventInput } from "@/lib/validators/event";
import { createEvent, publishEvent } from "@/lib/services/events";
import { revalidatePath } from "next/cache";

export async function createEventAction(input: CreateEventInput) {
  const session = await auth();
  if (!session?.user) return { error: "Unauthorized" };

  const profile = await prisma.organizerProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) return { error: "Organizer profile required" };

  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const event = await createEvent(parsed.data, profile.id);
  revalidatePath("/dashboard/organizer");
  return { success: true, eventId: event.id, slug: event.slug };
}

export async function publishEventAction(eventId: string) {
  const session = await auth();
  if (!session?.user) return { error: "Unauthorized" };

  const profile = await prisma.organizerProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) return { error: "Organizer profile required" };

  try {
    await publishEvent(eventId, profile.id);
    revalidatePath("/dashboard/organizer");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to publish" };
  }
}
