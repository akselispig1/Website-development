import Anthropic from "@anthropic-ai/sdk";
import {
  RestaurantContent,
  RestaurantTheme,
  contentPatchSchema,
  themePatchSchema,
  ContentPatch,
  ThemePatch,
  LAYOUT_STYLES,
} from "@/lib/schemas";

// The AI assistant is a *structured editor*, not a free-text generator. It can
// only emit two tool calls — update_content / update_theme — whose inputs are
// validated against the same Zod schemas the manual editors use. This keeps AI
// edits safe and predictable (matches the chosen scope: content + theme only).

export type AssistResult = {
  reply: string;
  contentPatch: ContentPatch | null;
  themePatch: ThemePatch | null;
  usage: { inputTokens: number; outputTokens: number };
};

const tools: Anthropic.Tool[] = [
  {
    name: "update_content",
    description:
      "Update the restaurant's textual content/info. Only include the fields you want to change.",
    input_schema: {
      type: "object",
      properties: {
        tagline: { type: "string" },
        description: { type: "string" },
        hours: { type: "string" },
        address: { type: "string" },
        phone: { type: "string" },
        email: { type: "string" },
        cuisine: { type: "string" },
        heroHeading: { type: "string" },
        heroSubheading: { type: "string" },
      },
    },
  },
  {
    name: "update_theme",
    description:
      "Update the restaurant's visual theme tokens. Colors must be hex like #b45309. Only include fields you want to change.",
    input_schema: {
      type: "object",
      properties: {
        primaryColor: { type: "string", description: "hex color, e.g. #b45309" },
        accentColor: { type: "string", description: "hex color" },
        backgroundColor: { type: "string", description: "hex color" },
        fontFamily: {
          type: "string",
          description: "CSS font-family stack",
        },
        layoutStyle: {
          type: "string",
          enum: LAYOUT_STYLES as unknown as string[],
        },
        heroImageUrl: { type: "string" },
      },
    },
  },
];

function systemPrompt(
  content: RestaurantContent,
  theme: RestaurantTheme
): string {
  return [
    "You are the in-dashboard design & content assistant for a restaurant's website.",
    "The restaurant owner describes changes in plain language; you apply them by calling the update_content and/or update_theme tools.",
    "Rules:",
    "- Only change what the owner asked for. Do not invent unrelated edits.",
    "- For colors, always use hex values.",
    "- layoutStyle must be one of: " + LAYOUT_STYLES.join(", ") + ".",
    "- If a request is outside your scope (menu items, bookings, code), briefly say so and don't call a tool.",
    "- After applying changes, reply with a short, friendly confirmation of what you changed.",
    "",
    "Current content (JSON): " + JSON.stringify(content),
    "Current theme (JSON): " + JSON.stringify(theme),
  ].join("\n");
}

export async function runAssistant(params: {
  message: string;
  content: RestaurantContent;
  theme: RestaurantTheme;
}): Promise<AssistResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }
  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model: process.env.AI_MODEL ?? "claude-sonnet-4-6",
    max_tokens: 1024,
    system: systemPrompt(params.content, params.theme),
    tools,
    messages: [{ role: "user", content: params.message }],
  });

  let contentPatch: ContentPatch | null = null;
  let themePatch: ThemePatch | null = null;
  const textParts: string[] = [];

  for (const block of response.content) {
    if (block.type === "text") {
      textParts.push(block.text);
    } else if (block.type === "tool_use") {
      if (block.name === "update_content") {
        const parsed = contentPatchSchema.safeParse(block.input);
        if (parsed.success) {
          contentPatch = { ...(contentPatch ?? {}), ...parsed.data };
        }
      } else if (block.name === "update_theme") {
        const parsed = themePatchSchema.safeParse(block.input);
        if (parsed.success) {
          themePatch = { ...(themePatch ?? {}), ...parsed.data };
        }
      }
    }
  }

  const reply =
    textParts.join("\n").trim() ||
    (contentPatch || themePatch
      ? "Done — I've applied your changes."
      : "I wasn't able to make that change. I can update your site's text and theme — try rephrasing.");

  return {
    reply,
    contentPatch,
    themePatch,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  };
}
