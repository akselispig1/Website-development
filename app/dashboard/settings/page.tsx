import { getCurrentUserRestaurant } from "@/lib/tenant";
import { parseContent, parseTheme } from "@/lib/schemas";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage() {
  const restaurant = await getCurrentUserRestaurant();
  if (!restaurant) return <p>No restaurant found.</p>;

  const content = parseContent(restaurant.content);
  const theme = parseTheme(restaurant.theme);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Site settings</h1>
      <p className="mt-1 text-gray-600">
        Edit your site&apos;s text and look. Prefer to just describe it? Use the{" "}
        <a href="/dashboard/assistant" className="text-blue-600 hover:underline">
          AI assistant
        </a>
        .
      </p>
      <div className="mt-6">
        <SettingsForm content={content} theme={theme} />
      </div>
    </div>
  );
}
