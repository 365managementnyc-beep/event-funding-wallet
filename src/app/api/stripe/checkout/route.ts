import { NextRequest, NextResponse } from "next/server";
import { contributeSchema } from "@/lib/validators/event";
import { initiateContribution } from "@/lib/services/contributions";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { eventId, ...rest } = body;

    if (!eventId) {
      return NextResponse.json({ error: "eventId is required" }, { status: 400 });
    }

    const parsed = contributeSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await initiateContribution({
      eventId,
      amountDollars: parsed.data.amount,
      contributorName: parsed.data.name,
      contributorEmail: parsed.data.email,
      anonymous: parsed.data.anonymous,
      message: parsed.data.message,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Checkout error:", error);
    const message = error instanceof Error ? error.message : "Something went wrong";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
