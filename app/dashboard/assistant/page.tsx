import Link from "next/link";
import { getCurrentUserRestaurant } from "@/lib/tenant";
import { getBalance } from "@/lib/credits";
import { AssistantChat } from "./AssistantChat";

export default async function AssistantPage() {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return <p>No restaurant found.</p>;

  const balance = await getBalance(restaurant.id);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">AI assistant</h1>
      <p className="mt-1 text-gray-600">
        Describe how you want your site to look or what it should say — the
        assistant updates it for you. It can change your text and theme (not the
        menu or bookings).
      </p>

      {balance <= 0 ? (
        <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-5">
          <p className="font-medium text-amber-800">You&apos;re out of AI credits.</p>
          <p className="mt-1 text-sm text-amber-700">
            Top up with a 5 CHF TWINT bundle to keep using the assistant.
          </p>
          <Link
            href="/dashboard/billing"
            className="mt-3 inline-block rounded bg-amber-600 px-4 py-2 text-sm text-white"
          >
            Top up credits
          </Link>
        </div>
      ) : (
        <div className="mt-6">
          <AssistantChat
            slug={restaurant.slug}
            initialBalance={balance}
          />
        </div>
      )}
    </div>
  );
}
