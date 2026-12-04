import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { ConflictError, ValidationError } from "@/lib/errors/app-error";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email is required").max(200),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  timezone: z.string().trim().min(1).max(100).default("UTC"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export async function registerUser(input: RegisterInput) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid registration data", parsed.error.flatten().fieldErrors);
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: normalizedEmail,
      passwordHash,
      timezone: parsed.data.timezone,
    },
    select: {
      id: true,
      email: true,
      name: true,
      timezone: true,
      createdAt: true,
    },
  });

  return user;
}

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
});

export async function updateUserProfile(userId: string, input: z.infer<typeof updateProfileSchema>) {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid profile data", parsed.error.flatten().fieldErrors);
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.timezone !== undefined ? { timezone: parsed.data.timezone } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      timezone: true,
      updatedAt: true,
    },
  });
}
