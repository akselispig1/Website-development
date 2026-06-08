import Stripe from "stripe";
import { getBaseUrl } from "@/lib/site";

// Payment layer is isolated here so a Swiss PSP could replace Stripe later.
// We sell a single 5 CHF token bundle paid with TWINT.

export const BUNDLE_AMOUNT_CHF_CENTS = 500; // 5.00 CHF

let cached: Stripe | null = null;

export function getStripe(): Stripe {
  if (cached) return cached;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  cached = new Stripe(key, { apiVersion: "2025-02-24.acacia" });
  return cached;
}

export function appUrl(): string {
  return getBaseUrl();
}
