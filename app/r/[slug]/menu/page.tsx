import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/tenant";
import { prisma } from "@/lib/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) return { title: "Menu" };
  return {
    title: `Menu — ${restaurant.name}`,
    description: `View the menu for ${restaurant.name}.`,
  };
}

export default async function MenuPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const menu = await prisma.menu.findFirst({
    where: { restaurantId: restaurant.id, isCurrent: true },
    orderBy: { uploadedAt: "desc" },
  });

  const pdfUrl = `/api/menu/${slug}/pdf`;

  return (
    <section>
      <h1
        className="text-3xl font-bold"
        style={{ color: "var(--color-primary)" }}
      >
        Menu
      </h1>

      {!menu ? (
        <p className="mt-6 opacity-70">
          The menu hasn&apos;t been published yet. Please check back soon.
        </p>
      ) : (
        <div className="mt-6">
          <object
            data={pdfUrl}
            type="application/pdf"
            className="h-[80vh] w-full rounded-lg border border-black/10"
          >
            <p className="p-4">
              Your browser can&apos;t display the PDF inline.{" "}
              <a
                href={pdfUrl}
                className="underline"
                style={{ color: "var(--color-primary)" }}
              >
                Download the menu
              </a>
              .
            </p>
          </object>
          <a
            href={pdfUrl}
            className="mt-4 inline-block text-sm underline"
            style={{ color: "var(--color-primary)" }}
          >
            Download menu (PDF)
          </a>
        </div>
      )}
    </section>
  );
}
