import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  defaultContent,
  defaultTheme,
  restaurantContentSchema,
  restaurantThemeSchema,
} from "../lib/schemas";

const prisma = new PrismaClient();

async function main() {
  const email = "owner@example.com";
  const password = "password123";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Demo Owner", passwordHash },
  });

  const name = "Bella Trattoria";
  const content = restaurantContentSchema.parse({
    ...defaultContent(name),
    tagline: "Authentic Italian, made fresh daily",
    description:
      "A family-run trattoria serving handmade pasta, wood-fired pizza, and Italian classics in a warm, welcoming setting.",
    hours: "Tue–Sun 17:00–23:00 (closed Mondays)",
    address: "Bahnhofstrasse 12, 8001 Zürich",
    phone: "+41 44 123 45 67",
    email: "hello@bellatrattoria.ch",
    cuisine: "Italian",
    heroHeading: "Bella Trattoria",
    heroSubheading: "Handmade pasta & wood-fired pizza in the heart of Zürich.",
  });
  const theme = restaurantThemeSchema.parse({
    primaryColor: "#b91c1c",
    accentColor: "#1f2937",
    backgroundColor: "#fff8f0",
    fontFamily: "Georgia, 'Times New Roman', serif",
    layoutStyle: "classic",
  });

  const restaurant = await prisma.restaurant.upsert({
    where: { slug: "bella" },
    update: {},
    create: {
      slug: "bella",
      name,
      content: JSON.stringify(content),
      theme: JSON.stringify(theme),
    },
  });

  await prisma.membership.upsert({
    where: {
      userId_restaurantId: { userId: user.id, restaurantId: restaurant.id },
    },
    update: {},
    create: { userId: user.id, restaurantId: restaurant.id, role: "OWNER" },
  });

  // Optionally pre-grant AI credits so the assistant can be tested without
  // making a real TWINT payment.
  if (process.env.SEED_FREE_TOKENS === "true") {
    const tokens = Number(process.env.TOKENS_PER_CHF5 ?? "500000");
    await prisma.creditBalance.upsert({
      where: { restaurantId: restaurant.id },
      update: { tokensRemaining: tokens },
      create: { restaurantId: restaurant.id, tokensRemaining: tokens },
    });
    await prisma.creditLedger.create({
      data: {
        restaurantId: restaurant.id,
        delta: tokens,
        reason: "TOPUP",
        note: "Seed dev grant",
      },
    });
  }

  // A couple of sample bookings.
  const now = new Date();
  await prisma.booking.createMany({
    data: [
      {
        restaurantId: restaurant.id,
        name: "Anna Müller",
        email: "anna@example.com",
        phone: "+41 79 000 00 01",
        partySize: 2,
        dateTime: new Date(now.getTime() + 1000 * 60 * 60 * 24),
        status: "PENDING",
        notes: "Window seat if possible",
      },
      {
        restaurantId: restaurant.id,
        name: "Marco Rossi",
        email: "marco@example.com",
        partySize: 4,
        dateTime: new Date(now.getTime() + 1000 * 60 * 60 * 48),
        status: "CONFIRMED",
      },
    ],
  });

  console.log("Seed complete.");
  console.log(`  Login:  ${email} / ${password}`);
  console.log(`  Public site: /r/${restaurant.slug}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
