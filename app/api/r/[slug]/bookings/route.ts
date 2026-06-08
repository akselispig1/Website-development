import { NextRequest, NextResponse } from "next/server";
import { getRestaurantBySlug } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { bookingInputSchema } from "@/lib/schemas";

// Public: create a booking request for a restaurant.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = bookingInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form and try again." },
      { status: 422 }
    );
  }

  const { name, email, phone, partySize, dateTime, notes } = parsed.data;
  await prisma.booking.create({
    data: {
      restaurantId: restaurant.id,
      name,
      email,
      phone: phone || null,
      partySize,
      dateTime,
      notes: notes || null,
      status: "PENDING",
    },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
