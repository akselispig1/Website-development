"use client";

import { useActionState } from "react";
import { uploadMenuAction, type MenuState } from "../actions";

const initial: MenuState = {};

export function MenuUploader() {
  const [state, formAction, pending] = useActionState(uploadMenuAction, initial);

  return (
    <form action={formAction} className="rounded-lg border border-gray-200 p-5">
      <label className="block text-sm font-medium">Upload a new PDF</label>
      <input
        type="file"
        name="menu"
        accept="application/pdf"
        required
        className="mt-2 block w-full text-sm"
      />
      <p className="mt-1 text-xs text-gray-500">PDF only, max 15 MB.</p>

      {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
      {state.ok && (
        <p className="mt-3 text-sm text-green-600">Menu updated.</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-4 rounded bg-gray-900 px-5 py-2 text-sm text-white hover:bg-gray-700 disabled:opacity-60"
      >
        {pending ? "Uploading…" : "Upload menu"}
      </button>
    </form>
  );
}
