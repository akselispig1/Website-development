import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { grantTokens } from "@/lib/credits";

// Stripe webhook: credits are granted ONLY here, after a verified successful
// payment — never from the client redirect — so payment can't be faked.
export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return new NextResponse("Webhook not configured", { status: 503 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return new NextResponse("Missing signature", { status: 400 });

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, sig, secret);
  } catch {
    return new NextResponse("Invalid signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    const payment = await prisma.payment.findUnique({
      where: { stripeSessionId: session.id },
    });

    // Idempotent: only grant once per payment.
    if (payment && payment.status !== "PAID") {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "PAID" },
      });
      await grantTokens(payment.restaurantId, payment.tokensGranted, {
        reason: "TOPUP",
        paymentId: payment.id,
        note: "TWINT 5 CHF bundle",
      });
    }
  }

  return NextResponse.json({ received: true });
}
