import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/tenant";
import { BookingForm } from "@/components/BookingForm";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) return { title: "Book a table" };
  return {
    title: `Book a table — ${restaurant.name}`,
    description: `Reserve a table at ${restaurant.name}.`,
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) notFound();

  return (
    <section>
      <h1
        className="text-3xl font-bold"
        style={{ color: "var(--color-primary)" }}
      >
        Book a table
      </h1>
      <p className="mt-2 opacity-70">
        Send a reservation request and {restaurant.name} will confirm by email.
      </p>
      <div className="mt-8">
        <BookingForm slug={slug} />
      </div>
    </section>
  );
}
