"use client";

import { useState } from "react";
import { runReactiveGeneration } from "@/app/app/reactive/actions";

export function ReactiveForm() {
  const [newsItems, setNewsItems] = useState("");
  const [monthLabel, setMonthLabel] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    const result = await runReactiveGeneration(
      newsItems.trim(),
      monthLabel.trim() || "This month"
    );
    if (result.error) {
      setStatus("error");
      setMessage(result.error);
      return;
    }
    setStatus("ok");
    setMessage("Suggestions generated. See list below.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <label className="block">
        <span className="text-sm text-charcoal/80">Month label</span>
        <input
          type="text"
          value={monthLabel}
          onChange={(e) => setMonthLabel(e.target.value)}
          className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded"
          placeholder="e.g. March 2026"
        />
      </label>
      <label className="block">
        <span className="text-sm text-charcoal/80">
          News items (JSON array or plain text)
        </span>
        <textarea
          value={newsItems}
          onChange={(e) => setNewsItems(e.target.value)}
          rows={12}
          className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded font-mono text-sm"
          placeholder='e.g. [{"title":"...","url":"...","source":"...","date":"...","snippet":"..."}] or plain list'
        />
      </label>
      <button
        type="submit"
        disabled={status === "loading" || !newsItems.trim()}
        className="px-4 py-2 bg-brass text-white rounded hover:bg-brass-light disabled:opacity-60"
      >
        {status === "loading" ? "Generating…" : "Generate suggestions"}
      </button>
      {message && (
        <p className={status === "error" ? "text-red-600" : "text-charcoal/70"}>{message}</p>
      )}
    </form>
  );
}
