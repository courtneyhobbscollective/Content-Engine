"use client";

import { useState } from "react";
import type { DbPost } from "@/types";

export function ExportActions({ approvedPosts }: { approvedPosts: DbPost[] }) {
  const [emailStatus, setEmailStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [emailMessage, setEmailMessage] = useState("");

  function downloadCsv() {
    const headers = ["date_placeholder", "platform", "asset_type", "hook", "caption", "hashtags"];
    const rows = approvedPosts.map((p) => {
      const caption = (p.edited_caption ?? p.caption).replace(/"/g, '""');
      const hashtags = Array.isArray(p.hashtags_json) ? p.hashtags_json.join(", ") : "";
      return ["TBD", p.platform, p.asset_type, p.hook ?? "", `"${caption}"`, hashtags];
    });
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "approved-posts.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadJson() {
    const data = approvedPosts.map((p) => ({
      date_placeholder: "TBD",
      platform: p.platform,
      asset_type: p.asset_type,
      hook: p.hook,
      caption: p.edited_caption ?? p.caption,
      hashtags: p.hashtags_json,
    }));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "approved-posts.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function sendDigest() {
    setEmailStatus("sending");
    setEmailMessage("");
    try {
      const res = await fetch("/api/digest", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setEmailStatus("error");
        setEmailMessage(data.error ?? "Failed to send");
        return;
      }
      setEmailStatus("ok");
      setEmailMessage("Digest sent to your email.");
    } catch (e) {
      setEmailStatus("error");
      setEmailMessage(e instanceof Error ? e.message : "Request failed");
    }
  }

  return (
    <div className="flex flex-wrap gap-4 items-center">
      <button
        type="button"
        onClick={downloadCsv}
        disabled={approvedPosts.length === 0}
        className="px-4 py-2 bg-brass text-white rounded hover:bg-brass-light disabled:opacity-60"
      >
        Download CSV ({approvedPosts.length} approved)
      </button>
      <button
        type="button"
        onClick={downloadJson}
        disabled={approvedPosts.length === 0}
        className="px-4 py-2 border border-charcoal/20 rounded hover:bg-charcoal/5 disabled:opacity-60"
      >
        Download JSON
      </button>
      <button
        type="button"
        onClick={sendDigest}
        disabled={emailStatus === "sending"}
        className="px-4 py-2 border border-brass text-brass rounded hover:bg-brass/10 disabled:opacity-60"
      >
        {emailStatus === "sending" ? "Sending…" : "Send digest email to me"}
      </button>
      {emailMessage && (
        <span className={emailStatus === "error" ? "text-red-600" : "text-charcoal/70"}>
          {emailMessage}
        </span>
      )}
    </div>
  );
}
