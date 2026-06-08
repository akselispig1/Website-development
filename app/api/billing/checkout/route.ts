import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUserRestaurant } from "@/lib/tenant";
import { getStripe, appUrl, BUNDLE_AMOUNT_CHF_CENTS } from "@/lib/stripe";
import { tokensPerBundle } from "@/lib/credits";

// Starts a Stripe Checkout session for one 5 CHF TWINT token bundle.
export async function POST() {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let stripe;
  try {
    stripe = getStripe();
  } catch {
    return NextResponse.json(
      { error: "Payments are not configured (missing Stripe key)." },
      { status: 503 }
    );
  }

  const tokens = tokensPerBundle();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["twint"],
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "chf",
          unit_amount: BUNDLE_AMOUNT_CHF_CENTS,
          product_data: {
            name: "AI assistant credits",
            description: `${tokens.toLocaleString()} tokens for ${restaurant.name}`,
          },
        },
      },
    ],
    metadata: { restaurantId: restaurant.id, tokens: String(tokens) },
    success_url: `${appUrl()}/dashboard/billing?status=success`,
    cancel_url: `${appUrl()}/dashboard/billing?status=cancelled`,
  });

  // Record a pending payment; tokens are only granted by the webhook.
  await prisma.payment.create({
    data: {
      restaurantId: restaurant.id,
      stripeSessionId: session.id,
      amountChf: BUNDLE_AMOUNT_CHF_CENTS,
      method: "twint",
      status: "PENDING",
      tokensGranted: tokens,
    },
  });

  return NextResponse.json({ url: session.url });
}
