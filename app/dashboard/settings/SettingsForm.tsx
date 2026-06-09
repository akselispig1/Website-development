"use client";

import { useActionState } from "react";
import { saveSettingsAction, type SettingsState } from "../actions";
import {
  RestaurantContent,
  RestaurantTheme,
  LAYOUT_STYLES,
} from "@/lib/schemas";

const initial: SettingsState = {};

export function SettingsForm({
  content,
  theme,
}: {
  content: RestaurantContent;
  theme: RestaurantTheme;
}) {
  const [state, formAction, pending] = useActionState(
    saveSettingsAction,
    initial
  );

  return (
    <form action={formAction} className="grid gap-8">
      <section className="grid gap-4">
        <h2 className="font-semibold">Content</h2>
        <Text name="heroHeading" label="Hero heading" defaultValue={content.heroHeading} />
        <Text
          name="heroSubheading"
          label="Hero subheading"
          defaultValue={content.heroSubheading}
        />
        <Text name="tagline" label="Tagline" defaultValue={content.tagline} />
        <Area name="description" label="Description" defaultValue={content.description} />
        <Text name="cuisine" label="Cuisine" defaultValue={content.cuisine} />
        <Area name="hours" label="Opening hours" defaultValue={content.hours} />
        <Text name="address" label="Address" defaultValue={content.address} />
        <div className="grid grid-cols-2 gap-4">
          <Text name="phone" label="Phone" defaultValue={content.phone} />
          <Text name="email" label="Email" defaultValue={content.email} />
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="font-semibold">Theme</h2>
        <div className="grid grid-cols-3 gap-4">
          <Color name="primaryColor" label="Primary" defaultValue={theme.primaryColor} />
          <Color name="accentColor" label="Accent" defaultValue={theme.accentColor} />
          <Color
            name="backgroundColor"
            label="Background"
            defaultValue={theme.backgroundColor}
          />
        </div>
        <Text name="fontFamily" label="Font family (CSS)" defaultValue={theme.fontFamily} />
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Layout style</span>
          <select
            name="layoutStyle"
            defaultValue={theme.layoutStyle}
            className="rounded border border-gray-300 px-3 py-2"
          >
            {LAYOUT_STYLES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <Text
          name="heroImageUrl"
          label="Hero image URL (optional)"
          defaultValue={theme.heroImageUrl}
        />
      </section>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-green-600">Saved.</p>}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-gray-900 px-6 py-3 text-white hover:bg-gray-700 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function Text({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        defaultValue={defaultValue}
        className="rounded border border-gray-300 px-3 py-2"
      />
    </label>
  );
}

function Area({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={3}
        className="rounded border border-gray-300 px-3 py-2"
      />
    </label>
  );
}

function Color({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        type="color"
        defaultValue={defaultValue}
        className="h-10 w-full rounded border border-gray-300"
      />
    </label>
  );
}
