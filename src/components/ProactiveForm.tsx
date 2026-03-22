"use client";

import { useState } from "react";
import { runProactiveGeneration } from "@/app/app/proactive/actions";

const MAX_WORDS = 30000;

export function ProactiveForm() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [monthLabel, setMonthLabel] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    const result = await runProactiveGeneration(title, text.trim(), monthLabel.trim() || "This month");
    if (result.error) {
      setStatus("error");
      setMessage(result.error);
      return;
    }
    setStatus("ok");
    setMessage("Plan generated. Scroll down to see posts.");
  }

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const overLimit = wordCount > MAX_WORDS;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <label className="block">
        <span className="text-sm text-charcoal/80">Essay title</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded"
          placeholder="e.g. The Future of Civic Trust"
        />
      </label>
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
          Essay text (up to ~{MAX_WORDS.toLocaleString()} words) — {wordCount.toLocaleString()} words
        </span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={14}
          className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded font-mono text-sm"
          placeholder="Paste your long-form essay here..."
        />
        {overLimit && (
          <p className="text-sm text-amber-700 mt-1">Over limit; first ~30k words will be used.</p>
        )}
      </label>
      <button
        type="submit"
        disabled={status === "loading" || !text.trim()}
        className="px-4 py-2 bg-brass text-white rounded hover:bg-brass-light disabled:opacity-60"
      >
        {status === "loading" ? "Generating…" : "Generate plan"}
      </button>
      {message && (
        <p className={status === "error" ? "text-red-600" : "text-charcoal/70"}>{message}</p>
      )}
    </form>
  );
}
