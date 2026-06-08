import { z } from "zod";

// Shared, validated shapes for the per-restaurant content + theme JSON blobs.
// These are the single source of truth used by: the manual dashboard editors,
// the public site renderer, AND the AI assistant's tool definitions. Keeping
// them here means the AI can only ever make edits the rest of the app accepts.

export const restaurantContentSchema = z.object({
  tagline: z.string().max(160).default(""),
  description: z.string().max(2000).default(""),
  hours: z.string().max(500).default(""),
  address: z.string().max(300).default(""),
  phone: z.string().max(40).default(""),
  email: z.string().max(120).default(""),
  cuisine: z.string().max(80).default(""),
  heroHeading: z.string().max(120).default(""),
  heroSubheading: z.string().max(240).default(""),
});

export type RestaurantContent = z.infer<typeof restaurantContentSchema>;

// Constrained design tokens. A small, safe set so AI restyles stay predictable.
export const LAYOUT_STYLES = ["classic", "modern", "elegant"] as const;

export const restaurantThemeSchema = z.object({
  primaryColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "must be a hex color")
    .default("#b45309"),
  accentColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "must be a hex color")
    .default("#1f2937"),
  backgroundColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "must be a hex color")
    .default("#fffaf3"),
  fontFamily: z.string().max(120).default("Georgia, 'Times New Roman', serif"),
  layoutStyle: z.enum(LAYOUT_STYLES).default("classic"),
  heroImageUrl: z.string().max(500).default(""),
});

export type RestaurantTheme = z.infer<typeof restaurantThemeSchema>;

// Partial variants used for patch-style updates (manual edits + AI tools).
export const contentPatchSchema = restaurantContentSchema.partial();
export const themePatchSchema = restaurantThemeSchema.partial();

export type ContentPatch = z.infer<typeof contentPatchSchema>;
export type ThemePatch = z.infer<typeof themePatchSchema>;

export function defaultContent(name: string): RestaurantContent {
  return restaurantContentSchema.parse({
    tagline: "Fresh food, warm welcome",
    description: `Welcome to ${name}.`,
    heroHeading: name,
    heroSubheading: "Book a table and explore our menu.",
  });
}

export function defaultTheme(): RestaurantTheme {
  return restaurantThemeSchema.parse({});
}

// Safe parsers that tolerate older/partial stored blobs by filling defaults.
export function parseContent(raw: string | null | undefined): RestaurantContent {
  try {
    return restaurantContentSchema.parse(JSON.parse(raw ?? "{}"));
  } catch {
    return restaurantContentSchema.parse({});
  }
}

export function parseTheme(raw: string | null | undefined): RestaurantTheme {
  try {
    return restaurantThemeSchema.parse(JSON.parse(raw ?? "{}"));
  } catch {
    return restaurantThemeSchema.parse({});
  }
}

// --- Booking input ---
export const bookingInputSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(160),
  phone: z.string().max(40).optional().or(z.literal("")),
  partySize: z.coerce.number().int().min(1).max(50),
  dateTime: z.coerce.date(),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

export type BookingInput = z.infer<typeof bookingInputSchema>;

export const BOOKING_STATUSES = ["PENDING", "CONFIRMED", "CANCELLED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
