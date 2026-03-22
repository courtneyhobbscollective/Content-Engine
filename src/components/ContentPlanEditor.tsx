"use client";

import { useState } from "react";
import { saveContentPlan } from "@/app/app/content-plan/actions";
import type { ContentPlanConfig } from "@/types";

export function ContentPlanEditor({
  workspaceId,
  initialConfig,
}: {
  workspaceId: string;
  initialConfig: ContentPlanConfig;
}) {
  const [config, setConfig] = useState(initialConfig);
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  function update<K extends keyof ContentPlanConfig>(key: K, value: ContentPlanConfig[K]) {
    setConfig((c) => ({ ...c, [key]: value }));
  }

  function updateAssetMix(key: keyof ContentPlanConfig["asset_mix"], value: number) {
    setConfig((c) => ({
      ...c,
      asset_mix: { ...c.asset_mix, [key]: value },
    }));
  }

  async function handleSave() {
    setStatus("saving");
    setMessage("");
    const result = await saveContentPlan(workspaceId, config);
    if (result?.error) {
      setStatus("error");
      setMessage(result.error);
      return;
    }
    setStatus("ok");
    setMessage("Saved.");
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="text-sm text-charcoal/80">Posts per month</span>
          <input
            type="number"
            min={1}
            value={config.posts_per_month}
            onChange={(e) => update("posts_per_month", parseInt(e.target.value, 10) || 0)}
            className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded"
          />
        </label>
        <label className="block">
          <span className="text-sm text-charcoal/80">Proactive %</span>
          <input
            type="number"
            min={0}
            max={100}
            value={config.proactive_percentage}
            onChange={(e) => update("proactive_percentage", parseInt(e.target.value, 10) || 0)}
            className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded"
          />
        </label>
        <label className="block">
          <span className="text-sm text-charcoal/80">Reactive %</span>
          <input
            type="number"
            min={0}
            max={100}
            value={config.reactive_percentage}
            onChange={(e) => update("reactive_percentage", parseInt(e.target.value, 10) || 0)}
            className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded"
          />
        </label>
      </div>
      <div>
        <span className="text-sm text-charcoal/80 block mb-2">Asset mix %</span>
        <div className="grid grid-cols-2 gap-4">
          {(["short_video", "image", "graphic", "carousel", "longform"] as const).map((key) => (
            <label key={key} className="block">
              <span className="text-sm capitalize">{key.replace("_", " ")}</span>
              <input
                type="number"
                min={0}
                max={100}
                value={config.asset_mix[key]}
                onChange={(e) => updateAssetMix(key, parseInt(e.target.value, 10) || 0)}
                className="mt-1 w-full px-3 py-2 border border-charcoal/20 rounded"
              />
            </label>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={status === "saving"}
          className="px-4 py-2 bg-brass text-white rounded hover:bg-brass-light disabled:opacity-60"
        >
          {status === "saving" ? "Saving…" : "Save config"}
        </button>
        {message && (
          <span className={status === "error" ? "text-red-600" : "text-charcoal/70"}>{message}</span>
        )}
      </div>
    </div>
  );
}
