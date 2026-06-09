import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getCurrentUserRestaurant } from "@/lib/tenant";
import { getBalance, chargeUsage } from "@/lib/credits";
import { runAssistant } from "@/lib/ai";
import { parseContent, parseTheme } from "@/lib/schemas";

const bodySchema = z.object({ message: z.string().min(1).max(2000) });

export async function POST(req: NextRequest) {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Gate on prepaid token balance.
  const balance = await getBalance(restaurant.id);
  if (balance <= 0) {
    return NextResponse.json(
      { error: "You're out of AI credits. Please top up to continue." },
      { status: 402 }
    );
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const content = parseContent(restaurant.content);
  const theme = parseTheme(restaurant.theme);

  let result;
  try {
    result = await runAssistant({ message: parsed.data.message, content, theme });
  } catch (err) {
    const msg =
      err instanceof Error && err.message.includes("ANTHROPIC_API_KEY")
        ? "AI is not configured (missing API key)."
        : "The AI assistant is temporarily unavailable.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  // Persist any validated patches the assistant produced.
  let applied = false;
  if (result.contentPatch || result.themePatch) {
    const newContent = { ...content, ...(result.contentPatch ?? {}) };
    const newTheme = { ...theme, ...(result.themePatch ?? {}) };
    await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: {
        content: JSON.stringify(newContent),
        theme: JSON.stringify(newTheme),
      },
    });
    applied = true;
    revalidatePath(`/r/${restaurant.slug}`);
    revalidatePath("/dashboard/settings");
  }

  // Meter the usage against the prepaid balance.
  const { remaining } = await chargeUsage(
    restaurant.id,
    result.usage.inputTokens,
    result.usage.outputTokens
  );

  return NextResponse.json({
    reply: result.reply,
    applied,
    balance: remaining,
  });
}
