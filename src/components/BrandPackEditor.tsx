"use client";

import { useState } from "react";
import { saveBrandPack } from "@/app/app/brand-pack/actions";

export function BrandPackEditor({
  workspaceId,
  initialJson,
}: {
  workspaceId: string;
  initialJson: object | null;
}) {
  const [jsonStr, setJsonStr] = useState(
    () => (initialJson ? JSON.stringify(initialJson, null, 2) : "{}")
  );
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSave() {
    setStatus("saving");
    setMessage("");
    try {
      const parsed = JSON.parse(jsonStr);
      const result = await saveBrandPack(workspaceId, parsed);
      if (result?.error) {
        setStatus("error");
        setMessage(result.error);
        return;
      }
      setStatus("ok");
      setMessage("Saved.");
    } catch (e) {
      setStatus("error");
      setMessage(e instanceof Error ? e.message : "Invalid JSON");
    }
  }

  return (
    <div className="space-y-4">
      <textarea
        value={jsonStr}
        onChange={(e) => setJsonStr(e.target.value)}
        className="w-full h-[420px] font-mono text-sm p-4 border border-charcoal/20 rounded bg-white text-charcoal"
        spellCheck={false}
      />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={status === "saving"}
          className="px-4 py-2 bg-brass text-white rounded hover:bg-brass-light disabled:opacity-60"
        >
          {status === "saving" ? "Saving…" : "Save brand pack"}
        </button>
        {message && (
          <span className={status === "error" ? "text-red-600" : "text-charcoal/70"}>{message}</span>
        )}
      </div>
    </div>
  );
}
