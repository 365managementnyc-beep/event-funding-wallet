import { NextRequest, NextResponse } from "next/server";
import { checkDeadlines } from "@/lib/services/automation";

export async function POST(req: NextRequest) {
  // Verify cron secret to prevent unauthorized triggers
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const results = await checkDeadlines();
    console.log("Cron: deadline check completed", results);
    return NextResponse.json({ success: true, processed: results.length, results });
  } catch (error) {
    console.error("Cron: deadline check failed", error);
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
