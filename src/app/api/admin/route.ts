import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkDeadlines, cancelEvent } from "@/lib/services/automation";
import { prisma } from "@/lib/db";

// Admin actions endpoint
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { action, eventId } = await req.json();

    switch (action) {
      case "check_deadlines": {
        const results = await checkDeadlines();
        return NextResponse.json({ results });
      }

      case "cancel_event": {
        if (!eventId) return NextResponse.json({ error: "eventId required" }, { status: 400 });
        await cancelEvent(eventId, session.user.id);
        return NextResponse.json({ success: true });
      }

      case "verify_organizer": {
        const { organizerProfileId } = await req.json();
        await prisma.organizerProfile.update({
          where: { id: organizerProfileId },
          data: { verified: true },
        });
        await prisma.adminActionLog.create({
          data: {
            adminId: session.user.id,
            action: "VERIFY_ORGANIZER",
            targetType: "organizer",
            targetId: organizerProfileId,
          },
        });
        return NextResponse.json({ success: true });
      }

      case "review_event": {
        if (!eventId) return NextResponse.json({ error: "eventId required" }, { status: 400 });
        await prisma.event.update({
          where: { id: eventId },
          data: { status: "UNDER_REVIEW" },
        });
        await prisma.adminActionLog.create({
          data: {
            adminId: session.user.id,
            action: "REVIEW_EVENT",
            targetType: "event",
            targetId: eventId,
          },
        });
        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Admin action error:", error);
    const message = error instanceof Error ? error.message : "Action failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
