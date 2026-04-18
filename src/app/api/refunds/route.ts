import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refundSchema } from "@/lib/validators/admin";
import { processRefund } from "@/lib/services/refunds";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = refundSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await processRefund({
      ...parsed.data,
      processedBy: session.user.id,
    });

    await prisma.adminActionLog.create({
      data: {
        adminId: session.user.id,
        action: `REFUND_${parsed.data.amountCents === 0 ? "FULL" : "PARTIAL"}`,
        targetType: "contribution",
        targetId: parsed.data.contributionId,
        details: {
          amountCents: parsed.data.amountCents,
          reason: parsed.data.reason,
        },
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Refund error:", error);
    const message = error instanceof Error ? error.message : "Refund failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
