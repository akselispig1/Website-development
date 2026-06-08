import { RestaurantContent } from "@/lib/schemas";

// Emits schema.org Restaurant structured data so Google can show rich results
// (name, address, hours, cuisine, reservations, menu link).
export function RestaurantJsonLd({
  name,
  slug,
  content,
  baseUrl,
}: {
  name: string;
  slug: string;
  content: RestaurantContent;
  baseUrl: string;
}) {
  const url = `${baseUrl}/r/${slug}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name,
    url,
    description: content.description || undefined,
    telephone: content.phone || undefined,
    email: content.email || undefined,
    servesCuisine: content.cuisine || undefined,
    address: content.address || undefined,
    openingHours: content.hours || undefined,
    acceptsReservations: true,
    menu: `${url}/menu`,
    potentialAction: {
      "@type": "ReserveAction",
      target: `${url}/book`,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
