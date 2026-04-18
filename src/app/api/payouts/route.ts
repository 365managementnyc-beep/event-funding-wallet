import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { payoutReleaseSchema } from "@/lib/validators/admin";
import { releasePayout, adminApprovePayout } from "@/lib/services/payouts";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = payoutReleaseSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { action } = body;

    if (action === "approve") {
      const result = await adminApprovePayout(parsed.data.eventId, session.user.id);
      return NextResponse.json(result);
    }

    const result = await releasePayout(parsed.data.eventId, session.user.id);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Payout error:", error);
    const message = error instanceof Error ? error.message : "Payout failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
