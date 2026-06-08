import { getCurrentUserRestaurant } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { updateBookingStatusAction } from "../actions";

export default async function BookingsPage() {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return <p>No restaurant found.</p>;

  const bookings = await prisma.booking.findMany({
    where: { restaurantId: restaurant.id },
    orderBy: { dateTime: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">Bookings</h1>
      <p className="mt-1 text-gray-600">{bookings.length} total</p>

      {bookings.length === 0 ? (
        <p className="mt-8 text-gray-500">No bookings yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b text-left text-gray-500">
                <th className="py-2 pr-4">When</th>
                <th className="py-2 pr-4">Guest</th>
                <th className="py-2 pr-4">Party</th>
                <th className="py-2 pr-4">Contact</th>
                <th className="py-2 pr-4">Notes</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b align-top">
                  <td className="py-3 pr-4 whitespace-nowrap">
                    {b.dateTime.toLocaleString()}
                  </td>
                  <td className="py-3 pr-4">{b.name}</td>
                  <td className="py-3 pr-4">{b.partySize}</td>
                  <td className="py-3 pr-4">
                    <div>{b.email}</div>
                    {b.phone && <div className="text-gray-500">{b.phone}</div>}
                  </td>
                  <td className="py-3 pr-4 text-gray-600">{b.notes ?? "—"}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={b.status} />
                    <form
                      action={updateBookingStatusAction}
                      className="mt-2 flex gap-1"
                    >
                      <input type="hidden" name="bookingId" value={b.id} />
                      <select
                        name="status"
                        defaultValue={b.status}
                        className="rounded border border-gray-300 px-1 py-0.5 text-xs"
                      >
                        <option value="PENDING">Pending</option>
                        <option value="CONFIRMED">Confirmed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                      <button className="rounded bg-gray-900 px-2 py-0.5 text-xs text-white">
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-800",
    CONFIRMED: "bg-green-100 text-green-800",
    CANCELLED: "bg-gray-200 text-gray-600",
  };
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
        colors[status] ?? "bg-gray-100"
      }`}
    >
      {status}
    </span>
  );
}
