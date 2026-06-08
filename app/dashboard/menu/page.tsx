import { getCurrentUserRestaurant } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { MenuUploader } from "./MenuUploader";

export default async function MenuPage() {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return <p>No restaurant found.</p>;

  const current = await prisma.menu.findFirst({
    where: { restaurantId: restaurant.id, isCurrent: true },
    orderBy: { uploadedAt: "desc" },
  });

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Menu</h1>
      <p className="mt-1 text-gray-600">
        Upload your menu as a PDF. It appears instantly on your public site.
      </p>

      <div className="mt-6 rounded-lg border border-gray-200 p-5">
        <p className="text-sm font-medium">Current menu</p>
        {current ? (
          <div className="mt-2 flex items-center gap-3 text-sm">
            <span>📄 {current.originalFileName}</span>
            <a
              href={`/r/${restaurant.slug}/menu`}
              target="_blank"
              className="text-blue-600 hover:underline"
            >
              View ↗
            </a>
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-500">No menu uploaded yet.</p>
        )}
      </div>

      <div className="mt-6">
        <MenuUploader />
      </div>
    </div>
  );
}
