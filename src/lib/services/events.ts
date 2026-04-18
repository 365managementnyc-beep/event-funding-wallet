import { prisma } from "@/lib/db";
import slugify from "slugify";
import { nanoid } from "nanoid";
import { CreateEventInput } from "@/lib/validators/event";
import { decimalToCents, calculatePlatformFee } from "@/lib/utils";

export async function createEvent(input: CreateEventInput, organizerProfileId: string) {
  const baseSlug = slugify(input.title, { lower: true, strict: true });
  const slug = `${baseSlug}-${nanoid(6)}`;

  return prisma.event.create({
    data: {
      organizerProfileId,
      title: input.title,
      slug,
      description: input.description,
      category: input.category,
      targetAmount: decimalToCents(input.targetAmount),
      minimumViableAmount: input.minimumViableAmount
        ? decimalToCents(input.minimumViableAmount)
        : null,
      deadline: new Date(input.deadline),
      eventDate: input.eventDate ? new Date(input.eventDate) : null,
      releaseRule: input.releaseRule,
      releaseDate: input.releaseDate ? new Date(input.releaseDate) : null,
      coverImage: input.coverImage || null,
      status: "DRAFT",
      eventGoal: {
        create: {},
      },
    },
  });
}

export async function publishEvent(eventId: string, organizerProfileId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerProfileId, status: "DRAFT" },
  });

  if (!event) throw new Error("Event not found or not in draft status");

  return prisma.event.update({
    where: { id: eventId },
    data: { status: "LIVE" },
  });
}

export async function getPublicEvent(slug: string) {
  return prisma.event.findUnique({
    where: { slug },
    include: {
      organizerProfile: {
        select: { displayName: true, verified: true },
      },
      contributions: {
        where: { status: { in: ["PAID", "PENDING_RELEASE", "PARTIALLY_REFUNDED"] } },
        select: {
          id: true,
          contributorName: true,
          anonymous: true,
          message: true,
          amountCents: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      },
      eventGoal: true,
    },
  });
}

export async function getOrganizerEvents(organizerProfileId: string) {
  return prisma.event.findMany({
    where: { organizerProfileId },
    include: { eventGoal: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateEventTotals(eventId: string) {
  const result = await prisma.contribution.aggregate({
    where: {
      eventId,
      status: { in: ["PAID", "PENDING_RELEASE", "PARTIALLY_REFUNDED"] },
    },
    _sum: { amountCents: true, amountRefundedCents: true },
    _count: true,
  });

  const totalRaised = (result._sum.amountCents ?? 0) - (result._sum.amountRefundedCents ?? 0);

  await prisma.event.update({
    where: { id: eventId },
    data: {
      totalRaisedCents: totalRaised,
      contributorCount: result._count,
    },
  });

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { targetAmount: true },
  });

  if (event) {
    const percent = event.targetAmount > 0
      ? Math.min(100, Math.round((totalRaised / event.targetAmount) * 100))
      : 0;

    await prisma.eventGoal.upsert({
      where: { eventId },
      update: {
        percentFunded: percent,
        ...(totalRaised >= event.targetAmount && {
          goalReachedAt: new Date(),
        }),
      },
      create: {
        eventId,
        percentFunded: percent,
        ...(totalRaised >= event.targetAmount && {
          goalReachedAt: new Date(),
        }),
      },
    });
  }

  return totalRaised;
}
