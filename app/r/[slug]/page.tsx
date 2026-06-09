import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/tenant";
import { parseContent, parseTheme } from "@/lib/schemas";
import { RestaurantJsonLd } from "@/components/RestaurantJsonLd";
import { getBaseUrl } from "@/lib/site";

function baseUrl() {
  return getBaseUrl();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) return { title: "Not found" };

  const content = parseContent(restaurant.content);
  const title = content.cuisine
    ? `${restaurant.name} — ${content.cuisine} restaurant`
    : restaurant.name;
  const description =
    content.description || content.tagline || `Welcome to ${restaurant.name}.`;
  const url = `${baseUrl()}/r/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: restaurant.name,
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function RestaurantHome({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const content = parseContent(restaurant.content);
  const theme = parseTheme(restaurant.theme);

  return (
    <>
      <RestaurantJsonLd
        name={restaurant.name}
        slug={slug}
        content={content}
        baseUrl={baseUrl()}
      />

      <section
        className="rounded-2xl px-8 py-16 text-center"
        style={{
          backgroundColor: "var(--color-primary)",
          color: "white",
          backgroundImage: theme.heroImageUrl
            ? `linear-gradient(rgba(0,0,0,0.45),rgba(0,0,0,0.45)), url(${theme.heroImageUrl})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <h1 className="text-4xl font-bold sm:text-5xl">
          {content.heroHeading || restaurant.name}
        </h1>
        {content.heroSubheading && (
          <p className="mx-auto mt-4 max-w-xl text-lg opacity-90">
            {content.heroSubheading}
          </p>
        )}
        <div className="mt-8 flex justify-center gap-4">
          <Link
            href={`/r/${slug}/book`}
            className="rounded bg-white px-6 py-3 font-medium"
            style={{ color: "var(--color-primary)" }}
          >
            Book a table
          </Link>
          <Link
            href={`/r/${slug}/menu`}
            className="rounded border border-white/70 px-6 py-3 font-medium text-white"
          >
            See the menu
          </Link>
        </div>
      </section>

      {content.tagline && (
        <p
          className="mt-12 text-center text-2xl font-semibold"
          style={{ color: "var(--color-accent)" }}
        >
          {content.tagline}
        </p>
      )}

      {content.description && (
        <p className="mx-auto mt-6 max-w-2xl text-center text-lg leading-relaxed">
          {content.description}
        </p>
      )}

      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        <InfoCard label="Hours" value={content.hours} />
        <InfoCard label="Address" value={content.address} />
        <InfoCard label="Contact" value={content.phone || content.email} />
      </div>
    </>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="rounded-lg border border-black/10 bg-white/60 p-5">
      <p
        className="text-xs font-semibold uppercase tracking-wide opacity-60"
        style={{ color: "var(--color-accent)" }}
      >
        {label}
      </p>
      <p className="mt-1 whitespace-pre-line">{value}</p>
    </div>
  );
}
