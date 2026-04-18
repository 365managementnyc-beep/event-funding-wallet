import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contributions = await prisma.contribution.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      event: { select: { title: true, slug: true } },
      refunds: true,
    },
  });

  return NextResponse.json(contributions);
}
