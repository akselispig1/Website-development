import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";

// Tenant resolution lives behind this single helper so the URL model can evolve
// (path-based now → subdomains / custom domains later) without touching pages.
//
// MVP: restaurants are addressed path-based at /r/[slug]. The host-based lookup
// (customDomain / subdomain) is wired here for the future upgrade but unused
// while sites are served under /r/[slug].

export async function getRestaurantBySlug(slug: string) {
  return prisma.restaurant.findUnique({ where: { slug } });
}

// Resolve a tenant from an incoming request host (custom domain or subdomain).
// Returns null in MVP unless a customDomain has been set. Kept so middleware /
// future routing can call one function.
export async function getRestaurantByHost(host: string | null) {
  if (!host) return null;
  const hostname = host.split(":")[0].toLowerCase();

  const byDomain = await prisma.restaurant.findFirst({
    where: { customDomain: hostname },
  });
  if (byDomain) return byDomain;

  const root = process.env.APP_URL
    ? new URL(process.env.APP_URL).hostname
    : "localhost";
  if (hostname.endsWith(`.${root}`)) {
    const sub = hostname.slice(0, -1 * (`.${root}`.length));
    if (sub && sub !== "www") {
      return prisma.restaurant.findUnique({ where: { slug: sub } });
    }
  }
  return null;
}

// Returns the restaurant the signed-in user manages, or null. MVP assumes one
// restaurant per owner; the membership table already supports more.
export async function getCurrentUserRestaurant() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const membership = await prisma.membership.findFirst({
    where: { userId: session.user.id },
    include: { restaurant: true },
    orderBy: { createdAt: "asc" },
  });
  return membership?.restaurant ?? null;
}

// Throws-free guard: ensures the signed-in user owns the given restaurant.
export async function userCanManage(restaurantId: string): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  const membership = await prisma.membership.findUnique({
    where: {
      userId_restaurantId: { userId: session.user.id, restaurantId },
    },
  });
  return Boolean(membership);
}
