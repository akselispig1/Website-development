import { prisma } from "@/lib/db";

// AI usage is metered against a prepaid per-restaurant token balance. All
// mutations go through here so the running balance and the append-only ledger
// never drift apart.

export function tokensPerBundle(): number {
  return Number(process.env.TOKENS_PER_CHF5 ?? "500000");
}

export function tokenMarkup(): number {
  return Number(process.env.AI_TOKEN_MARKUP ?? "1.3");
}

export async function getBalance(restaurantId: string): Promise<number> {
  const bal = await prisma.creditBalance.findUnique({
    where: { restaurantId },
  });
  return bal?.tokensRemaining ?? 0;
}

// Grant tokens (top-up). Idempotency for payments is enforced by the caller via
// the Payment.stripeSessionId unique constraint before calling this.
export async function grantTokens(
  restaurantId: string,
  tokens: number,
  opts: { reason?: string; paymentId?: string; note?: string } = {}
): Promise<number> {
  const result = await prisma.$transaction(async (tx) => {
    const balance = await tx.creditBalance.upsert({
      where: { restaurantId },
      create: { restaurantId, tokensRemaining: tokens },
      update: { tokensRemaining: { increment: tokens } },
    });
    await tx.creditLedger.create({
      data: {
        restaurantId,
        delta: tokens,
        reason: opts.reason ?? "TOPUP",
        paymentId: opts.paymentId,
        note: opts.note,
      },
    });
    return balance.tokensRemaining;
  });
  return result;
}

// Deduct billed tokens for one AI request. `tokensIn`/`tokensOut` are the raw
// model usage; the billed amount applies the configured markup. Balance is
// floored at zero (we never go negative even if a single call overshoots).
export async function chargeUsage(
  restaurantId: string,
  tokensIn: number,
  tokensOut: number
): Promise<{ billed: number; remaining: number }> {
  const billed = Math.ceil((tokensIn + tokensOut) * tokenMarkup());

  const remaining = await prisma.$transaction(async (tx) => {
    const current = await tx.creditBalance.findUnique({
      where: { restaurantId },
    });
    const next = Math.max(0, (current?.tokensRemaining ?? 0) - billed);
    await tx.creditBalance.upsert({
      where: { restaurantId },
      create: { restaurantId, tokensRemaining: next },
      update: { tokensRemaining: next },
    });
    await tx.creditLedger.create({
      data: {
        restaurantId,
        delta: -billed,
        reason: "AI_USAGE",
        tokensIn,
        tokensOut,
      },
    });
    return next;
  });

  return { billed, remaining };
}
