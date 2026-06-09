"use client";

import { useState } from "react";

type Msg = { role: "user" | "assistant"; text: string; applied?: boolean };

export function AssistantChat({
  slug,
  initialBalance,
}: {
  slug: string;
  initialBalance: number;
}) {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      text: "Hi! Tell me how you'd like your site to look or read. For example: \"Make the theme a warm terracotta orange\" or \"Set our hours to Tue–Sun, 5pm to 11pm.\"",
    },
  ]);
  const [input, setInput] = useState("");
  const [balance, setBalance] = useState(initialBalance);
  const [busy, setBusy] = useState(false);

  async function send() {
    const message = input.trim();
    if (!message || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: message }]);
    setBusy(true);

    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          { role: "assistant", text: data.error ?? "Something went wrong." },
        ]);
      } else {
        setBalance(data.balance);
        setMessages((m) => [
          ...m,
          { role: "assistant", text: data.reply, applied: data.applied },
        ]);
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: "Network error — please try again." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-gray-200">
      <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-2 text-xs text-gray-500">
        <span>AI credits: {balance.toLocaleString()}</span>
        <a
          href={`/r/${slug}`}
          target="_blank"
          className="text-blue-600 hover:underline"
        >
          Preview site ↗
        </a>
      </div>

      <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "text-right" : "text-left"}
          >
            <div
              className={`inline-block max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                m.role === "user"
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {m.text}
              {m.applied && (
                <span className="mt-1 block text-xs text-green-600">
                  ✓ Changes applied to your site
                </span>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="text-sm text-gray-400">Thinking…</div>}
      </div>

      <div className="flex gap-2 border-t p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Describe a change…"
          disabled={busy}
          className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm"
        />
        <button
          onClick={send}
          disabled={busy}
          className="rounded bg-gray-900 px-5 py-2 text-sm text-white disabled:opacity-60"
        >
          Send
        </button>
      </div>
    </div>
  );
}
