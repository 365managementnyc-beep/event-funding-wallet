import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createConnectAccount, createAccountLink } from "@/lib/stripe/connect";

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.organizerProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    return NextResponse.json({ error: "Organizer profile not found" }, { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  let stripeAccountId = profile.stripeAccountId;

  if (!stripeAccountId) {
    const account = await createConnectAccount(session.user.email!);
    stripeAccountId = account.id;

    await prisma.organizerProfile.update({
      where: { id: profile.id },
      data: { stripeAccountId: account.id },
    });
  }

  const accountLink = await createAccountLink(
    stripeAccountId,
    `${baseUrl}/dashboard/organizer?onboarding=complete`,
    `${baseUrl}/dashboard/organizer?onboarding=refresh`
  );

  return NextResponse.json({ url: accountLink.url });
}
