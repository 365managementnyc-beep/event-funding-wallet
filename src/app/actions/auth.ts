"use server";

import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { registerSchema, type RegisterInput } from "@/lib/validators/auth";
import { signIn } from "@/lib/auth";

export async function registerUser(input: RegisterInput): Promise<{ success?: boolean; error?: Record<string, string[]> | string }> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  }

  const { name, email, password, role } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: { email: ["An account with this email already exists"] } };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: role === "ORGANIZER" ? "ORGANIZER" : "CONTRIBUTOR",
    },
  });

  // If organizer role, create organizer profile
  if (role === "ORGANIZER") {
    await prisma.organizerProfile.create({
      data: {
        userId: user.id,
        displayName: name,
      },
    });
  }

  return { success: true };
}

export async function loginUser(email: string, password: string) {
  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    return { success: true };
  } catch {
    return { error: "Invalid email or password" };
  }
}
