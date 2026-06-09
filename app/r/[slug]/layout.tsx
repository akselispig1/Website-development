import Link from "next/link";
import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/tenant";
import { parseContent, parseTheme } from "@/lib/schemas";
import { themeToCssVars } from "./theme";

// Always render with the latest data so owner/AI edits show immediately
// (no stale CDN/full-route cache on Vercel). Applies to all /r/[slug] pages.
export const dynamic = "force-dynamic";

export default async function RestaurantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const content = parseContent(restaurant.content);
  const theme = parseTheme(restaurant.theme);

  return (
    <div className="tenant-site min-h-screen" style={themeToCssVars(theme)}>
      <header className="border-b border-black/10">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link
            href={`/r/${slug}`}
            className="text-xl font-bold"
            style={{ color: "var(--color-primary)" }}
          >
            {restaurant.name}
          </Link>
          <nav className="flex gap-6 text-sm font-medium">
            <Link href={`/r/${slug}`} className="hover:opacity-70">
              Home
            </Link>
            <Link href={`/r/${slug}/menu`} className="hover:opacity-70">
              Menu
            </Link>
            <Link
              href={`/r/${slug}/book`}
              className="rounded px-4 py-1.5 text-white"
              style={{ backgroundColor: "var(--color-primary)" }}
            >
              Book a table
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">{children}</div>

      <footer className="border-t border-black/10">
        <div className="mx-auto max-w-4xl px-6 py-8 text-sm opacity-70">
          <p className="font-semibold">{restaurant.name}</p>
          {content.address && <p>{content.address}</p>}
          {content.phone && <p>{content.phone}</p>}
          {content.hours && <p className="mt-1">{content.hours}</p>}
        </div>
      </footer>
    </div>
  );
}
