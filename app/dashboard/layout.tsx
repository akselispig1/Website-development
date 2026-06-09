import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCurrentUserRestaurant } from "@/lib/tenant";
import { getBalance } from "@/lib/credits";
import { signOutAction } from "./actions";

// Dashboard always reflects current data (balance, bookings, saved settings).
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const restaurant = await getCurrentUserRestaurant();
  const balance = restaurant ? await getBalance(restaurant.id) : 0;

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r border-gray-200 bg-gray-50 p-5">
        <Link href="/dashboard" className="text-lg font-bold">
          TableCraft
        </Link>
        {restaurant && (
          <p className="mt-1 text-xs text-gray-500">{restaurant.name}</p>
        )}

        <nav className="mt-8 grid gap-1 text-sm">
          <NavLink href="/dashboard">Overview</NavLink>
          <NavLink href="/dashboard/bookings">Bookings</NavLink>
          <NavLink href="/dashboard/menu">Menu</NavLink>
          <NavLink href="/dashboard/settings">Site settings</NavLink>
          <NavLink href="/dashboard/assistant">AI assistant</NavLink>
          <NavLink href="/dashboard/billing">Billing &amp; credits</NavLink>
        </nav>

        <div className="mt-8 rounded border border-gray-200 bg-white p-3 text-xs">
          <p className="text-gray-500">AI credits</p>
          <p className="text-lg font-semibold">{balance.toLocaleString()}</p>
          <Link
            href="/dashboard/billing"
            className="mt-1 inline-block text-blue-600 hover:underline"
          >
            Top up
          </Link>
        </div>

        {restaurant && (
          <a
            href={`/r/${restaurant.slug}`}
            target="_blank"
            className="mt-6 block text-xs text-blue-600 hover:underline"
          >
            View public site ↗
          </a>
        )}

        <form action={signOutAction} className="mt-6">
          <button className="text-xs text-gray-500 hover:underline">
            Sign out
          </button>
        </form>
      </aside>

      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded px-3 py-2 text-gray-700 hover:bg-gray-200"
    >
      {children}
    </Link>
  );
}
