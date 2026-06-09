import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { getBaseUrl } from "@/lib/site";

function baseUrl() {
  return getBaseUrl();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = baseUrl();
  let restaurants: { slug: string; updatedAt: Date }[] = [];
  try {
    restaurants = await prisma.restaurant.findMany({
      select: { slug: true, updatedAt: true },
    });
  } catch {
    // Database may be unavailable at build time; emit just the root.
  }

  const restaurantUrls: MetadataRoute.Sitemap = restaurants.flatMap((r) => [
    { url: `${base}/r/${r.slug}`, lastModified: r.updatedAt },
    { url: `${base}/r/${r.slug}/menu`, lastModified: r.updatedAt },
    { url: `${base}/r/${r.slug}/book`, lastModified: r.updatedAt },
  ]);

  return [{ url: base, lastModified: new Date() }, ...restaurantUrls];
}
