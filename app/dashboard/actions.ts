"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { signOut } from "@/lib/auth";
import { getCurrentUserRestaurant, userCanManage } from "@/lib/tenant";
import { saveMenuPdf } from "@/lib/storage";
import {
  contentPatchSchema,
  themePatchSchema,
  parseContent,
  parseTheme,
  BOOKING_STATUSES,
  BookingStatus,
} from "@/lib/schemas";

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export type SettingsState = { ok?: boolean; error?: string };

// Save manual edits to content + theme from the settings form.
export async function saveSettingsAction(
  _prev: SettingsState,
  formData: FormData
): Promise<SettingsState> {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return { error: "No restaurant found." };

  const contentPatch = contentPatchSchema.safeParse({
    tagline: formData.get("tagline") ?? undefined,
    description: formData.get("description") ?? undefined,
    hours: formData.get("hours") ?? undefined,
    address: formData.get("address") ?? undefined,
    phone: formData.get("phone") ?? undefined,
    email: formData.get("email") ?? undefined,
    cuisine: formData.get("cuisine") ?? undefined,
    heroHeading: formData.get("heroHeading") ?? undefined,
    heroSubheading: formData.get("heroSubheading") ?? undefined,
  });
  const themePatch = themePatchSchema.safeParse({
    primaryColor: formData.get("primaryColor") ?? undefined,
    accentColor: formData.get("accentColor") ?? undefined,
    backgroundColor: formData.get("backgroundColor") ?? undefined,
    fontFamily: formData.get("fontFamily") ?? undefined,
    layoutStyle: formData.get("layoutStyle") ?? undefined,
    heroImageUrl: formData.get("heroImageUrl") ?? undefined,
  });

  if (!contentPatch.success || !themePatch.success) {
    return { error: "Some values were invalid (check colour formats)." };
  }

  const content = { ...parseContent(restaurant.content), ...contentPatch.data };
  const theme = { ...parseTheme(restaurant.theme), ...themePatch.data };

  await prisma.restaurant.update({
    where: { id: restaurant.id },
    data: { content: JSON.stringify(content), theme: JSON.stringify(theme) },
  });

  revalidatePath("/dashboard/settings");
  revalidatePath(`/r/${restaurant.slug}`);
  return { ok: true };
}

export type MenuState = { ok?: boolean; error?: string };

export async function uploadMenuAction(
  _prev: MenuState,
  formData: FormData
): Promise<MenuState> {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return { error: "No restaurant found." };

  const file = formData.get("menu");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Please choose a PDF file." };
  }
  if (file.type !== "application/pdf") {
    return { error: "The menu must be a PDF file." };
  }
  if (file.size > 15 * 1024 * 1024) {
    return { error: "PDF is too large (max 15 MB)." };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const { storedPath } = await saveMenuPdf(restaurant.id, file.name, bytes);

  // New upload becomes the current menu; previous ones are kept as history.
  await prisma.$transaction([
    prisma.menu.updateMany({
      where: { restaurantId: restaurant.id, isCurrent: true },
      data: { isCurrent: false },
    }),
    prisma.menu.create({
      data: {
        restaurantId: restaurant.id,
        pdfPath: storedPath,
        originalFileName: file.name,
        isCurrent: true,
      },
    }),
  ]);

  revalidatePath("/dashboard/menu");
  revalidatePath(`/r/${restaurant.slug}/menu`);
  return { ok: true };
}

// Change a booking's status (PENDING/CONFIRMED/CANCELLED).
export async function updateBookingStatusAction(formData: FormData) {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return;

  const bookingId = String(formData.get("bookingId") ?? "");
  const status = String(formData.get("status") ?? "") as BookingStatus;
  if (!BOOKING_STATUSES.includes(status)) return;

  // Ensure the booking belongs to a restaurant this user manages.
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || !(await userCanManage(booking.restaurantId))) return;

  await prisma.booking.update({ where: { id: bookingId }, data: { status } });
  revalidatePath("/dashboard/bookings");
}
