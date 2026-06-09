import { getCurrentUserRestaurant } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { getBalance, tokensPerBundle } from "@/lib/credits";
import { TopUpButton } from "./TopUpButton";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return <p>No restaurant found.</p>;

  const { status } = await searchParams;
  const [balance, ledger] = await Promise.all([
    getBalance(restaurant.id),
    prisma.creditLedger.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Billing &amp; credits</h1>
      <p className="mt-1 text-gray-600">
        The AI assistant uses prepaid credits. Top up with TWINT whenever you
        need more.
      </p>

      {status === "success" && (
        <p className="mt-4 rounded bg-green-50 px-4 py-3 text-sm text-green-700">
          Payment received. Your credits will appear within a few seconds.
        </p>
      )}
      {status === "cancelled" && (
        <p className="mt-4 rounded bg-gray-100 px-4 py-3 text-sm text-gray-600">
          Payment cancelled.
        </p>
      )}

      <div className="mt-6 flex items-center justify-between rounded-lg border border-gray-200 p-6">
        <div>
          <p className="text-sm text-gray-500">Current balance</p>
          <p className="text-3xl font-bold">{balance.toLocaleString()}</p>
          <p className="text-xs text-gray-500">tokens</p>
        </div>
        <div className="text-right">
          <TopUpButton />
          <p className="mt-2 text-xs text-gray-500">
            5 CHF = {tokensPerBundle().toLocaleString()} tokens
          </p>
        </div>
      </div>

      <h2 className="mt-10 font-semibold">History</h2>
      {ledger.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">No activity yet.</p>
      ) : (
        <table className="mt-3 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2 pr-4">Detail</th>
              <th className="py-2 pr-4 text-right">Change</th>
            </tr>
          </thead>
          <tbody>
            {ledger.map((row) => (
              <tr key={row.id} className="border-b">
                <td className="py-2 pr-4 whitespace-nowrap">
                  {row.createdAt.toLocaleString()}
                </td>
                <td className="py-2 pr-4">
                  {row.reason === "TOPUP" ? "Top-up" : "AI usage"}
                </td>
                <td className="py-2 pr-4 text-gray-500">
                  {row.reason === "AI_USAGE"
                    ? `in ${row.tokensIn ?? 0} / out ${row.tokensOut ?? 0}`
                    : (row.note ?? "—")}
                </td>
                <td
                  className={`py-2 pr-4 text-right font-medium ${
                    row.delta >= 0 ? "text-green-600" : "text-gray-700"
                  }`}
                >
                  {row.delta >= 0 ? "+" : ""}
                  {row.delta.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
