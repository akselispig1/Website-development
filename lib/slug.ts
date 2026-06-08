import { prisma } from "@/lib/db";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

// Returns a slug unique across restaurants, appending -2, -3, … if needed.
export async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || "restaurant";
  let candidate = root;
  let n = 1;
  // Loop is bounded in practice; collisions are rare.
  while (await prisma.restaurant.findUnique({ where: { slug: candidate } })) {
    n += 1;
    candidate = `${root}-${n}`;
  }
  return candidate;
}
