"use client";

import { useState } from "react";

export function TopUpButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function topUp() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error ?? "Could not start payment.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        onClick={topUp}
        disabled={busy}
        className="rounded bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60"
      >
        {busy ? "Redirecting…" : "Buy 5 CHF of AI usage (TWINT)"}
      </button>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
