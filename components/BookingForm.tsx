"use client";

import { useState } from "react";

export function BookingForm({ slug }: { slug: string }) {
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">(
    "idle"
  );
  const [error, setError] = useState<string>("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("saving");
    setError("");
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch(`/api/r/${slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Could not submit your booking.");
      }
      setStatus("done");
      form.reset();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-lg border border-black/10 bg-white/70 p-6">
        <p className="text-lg font-semibold">Thank you! 🎉</p>
        <p className="mt-2 opacity-80">
          Your booking request has been received. The restaurant will confirm
          shortly.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-4 text-sm underline"
          style={{ color: "var(--color-primary)" }}
        >
          Make another booking
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-lg gap-4">
      <Field label="Name" name="name" required />
      <Field label="Email" name="email" type="email" required />
      <Field label="Phone" name="phone" type="tel" />
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Party size"
          name="partySize"
          type="number"
          required
          min={1}
          max={50}
          defaultValue={2}
        />
        <Field
          label="Date & time"
          name="dateTime"
          type="datetime-local"
          required
        />
      </div>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Notes (optional)</span>
        <textarea
          name="notes"
          rows={3}
          className="rounded border border-black/20 bg-white px-3 py-2"
        />
      </label>

      {status === "error" && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <button
        type="submit"
        disabled={status === "saving"}
        className="rounded px-6 py-3 font-medium text-white disabled:opacity-60"
        style={{ backgroundColor: "var(--color-primary)" }}
      >
        {status === "saving" ? "Submitting…" : "Request booking"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  min,
  max,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  min?: number;
  max?: number;
  defaultValue?: string | number;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        min={min}
        max={max}
        defaultValue={defaultValue}
        className="rounded border border-black/20 bg-white px-3 py-2"
      />
    </label>
  );
}
