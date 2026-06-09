"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, signIn } from "@/lib/auth";
import { uniqueSlug } from "@/lib/slug";
import {
  defaultContent,
  defaultTheme,
  restaurantContentSchema,
} from "@/lib/schemas";

const signupSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(160),
  password: z.string().min(8).max(200),
  restaurantName: z.string().min(1).max(120),
});

export type SignupState = { error?: string };

export async function signupAction(
  _prev: SignupState,
  formData: FormData
): Promise<SignupState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    restaurantName: formData.get("restaurantName"),
  });
  if (!parsed.success) {
    return { error: "Please fill in all fields (password min 8 characters)." };
  }
  const { name, email, password, restaurantName } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (existing) {
    return { error: "An account with that email already exists." };
  }

  const slug = await uniqueSlug(restaurantName);
  const content = restaurantContentSchema.parse({
    ...defaultContent(restaurantName),
    heroHeading: restaurantName,
  });

  await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      name,
      passwordHash: await hashPassword(password),
      memberships: {
        create: {
          role: "OWNER",
          restaurant: {
            create: {
              slug,
              name: restaurantName,
              content: JSON.stringify(content),
              theme: JSON.stringify(defaultTheme()),
            },
          },
        },
      },
    },
  });

  // Sign the new owner in and send them to the dashboard.
  await signIn("credentials", {
    email: email.toLowerCase(),
    password,
    redirectTo: "/dashboard",
  });

  return {};
}
