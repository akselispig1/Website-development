import Link from "next/link";
import { getCurrentUserRestaurant } from "@/lib/tenant";
import { prisma } from "@/lib/db";

export default async function DashboardHome() {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Welcome</h1>
        <p className="mt-2 text-gray-600">No restaurant is linked to your account.</p>
      </div>
    );
  }

  const [pending, upcoming, hasMenu] = await Promise.all([
    prisma.booking.count({
      where: { restaurantId: restaurant.id, status: "PENDING" },
    }),
    prisma.booking.count({
      where: { restaurantId: restaurant.id, dateTime: { gte: new Date() } },
    }),
    prisma.menu.findFirst({
      where: { restaurantId: restaurant.id, isCurrent: true },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Overview</h1>
      <p className="mt-1 text-gray-600">
        Manage {restaurant.name} from here.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Pending bookings" value={pending} href="/dashboard/bookings" />
        <Stat label="Upcoming bookings" value={upcoming} href="/dashboard/bookings" />
        <Stat
          label="Menu"
          value={hasMenu ? "Published" : "Not set"}
          href="/dashboard/menu"
        />
      </div>

      <div className="mt-10 rounded-lg border border-gray-200 p-6">
        <h2 className="font-semibold">Quick start</h2>
        <ul className="mt-3 list-inside list-disc text-sm text-gray-600">
          <li>
            <Link href="/dashboard/menu" className="text-blue-600 hover:underline">
              Upload your menu PDF
            </Link>
          </li>
          <li>
            <Link href="/dashboard/settings" className="text-blue-600 hover:underline">
              Edit your site content &amp; theme
            </Link>
          </li>
          <li>
            <Link href="/dashboard/assistant" className="text-blue-600 hover:underline">
              Ask the AI assistant to restyle your site
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  href,
}: {
  label: string;
  value: number | string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-gray-200 p-5 hover:bg-gray-50"
    >
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </Link>
  );
}
