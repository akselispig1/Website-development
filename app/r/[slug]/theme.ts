import type { CSSProperties } from "react";
import { RestaurantTheme } from "@/lib/schemas";

// Converts validated theme tokens into the CSS custom properties the public
// site (and Tailwind's `brand`/`accent`/`font-site` utilities) read from.
export function themeToCssVars(theme: RestaurantTheme): CSSProperties {
  return {
    "--color-primary": theme.primaryColor,
    "--color-accent": theme.accentColor,
    "--color-background": theme.backgroundColor,
    "--font-family": theme.fontFamily,
  } as CSSProperties;
}
