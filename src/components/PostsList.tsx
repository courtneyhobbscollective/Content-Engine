"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updatePostStatus, updatePostCaption, regeneratePost } from "@/lib/posts";
import type { DbPost, PostStatus } from "@/types";

export function PostsList({
  workspaceId,
  posts,
}: {
  workspaceId: string;
  posts: DbPost[];
}) {
  const router = useRouter();

  async function handleStatus(postId: string, status: PostStatus) {
    await updatePostStatus(postId, status);
    router.refresh();
  }

  async function handleCaptionChange(postId: string, caption: string) {
    await updatePostCaption(postId, caption);
    router.refresh();
  }

  async function handleRegenerate(postId: string) {
    await regeneratePost(postId);
    router.refresh();
  }

  if (!posts.length) {
    return (
      <p className="text-charcoal/70 text-sm">No generated posts yet. Use the form above to generate a plan.</p>
    );
  }

  return (
    <ul className="space-y-4">
      {posts.map((p) => (
        <PostCard
          key={p.id}
          post={p}
          onApprove={() => handleStatus(p.id, "approved")}
          onReject={() => handleStatus(p.id, "rejected")}
          onCaptionChange={(caption) => handleCaptionChange(p.id, caption)}
          onRegenerate={() => handleRegenerate(p.id)}
        />
      ))}
    </ul>
  );
}

function PostCard({
  post,
  onApprove,
  onReject,
  onCaptionChange,
  onRegenerate,
}: {
  post: DbPost;
  onApprove: () => void;
  onReject: () => void;
  onCaptionChange: (caption: string) => void;
  onRegenerate: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draftCaption, setDraftCaption] = useState(post.edited_caption ?? post.caption);

  return (
    <li className="border border-charcoal/10 rounded-lg p-4 bg-white">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-xs font-medium text-brass">{post.platform}</span>
        <span className="text-xs text-charcoal/60">{post.asset_type}</span>
        {post.pillar && (
          <span className="text-xs text-charcoal/50">{post.pillar}</span>
        )}
        <span className="text-xs text-charcoal/50 ml-auto">
          Score: {post.confidence_score ?? "—"}
        </span>
      </div>
      {post.hook && (
        <p className="text-sm font-medium text-charcoal mb-1">Hook: {post.hook}</p>
      )}
      {editing ? (
        <div className="space-y-2">
          <textarea
            value={draftCaption}
            onChange={(e) => setDraftCaption(e.target.value)}
            className="w-full text-sm p-2 border rounded"
            rows={4}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onCaptionChange(draftCaption);
                setEditing(false);
              }}
              className="text-sm px-2 py-1 bg-brass text-white rounded"
            >
              Save caption
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftCaption(post.edited_caption ?? post.caption);
                setEditing(false);
              }}
              className="text-sm px-2 py-1 border rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-charcoal/90 whitespace-pre-wrap mb-2">{post.edited_caption ?? post.caption}</p>
      )}
      {Array.isArray(post.hashtags_json) && post.hashtags_json.length > 0 && (
        <p className="text-xs text-charcoal/60 mb-2">
          {post.hashtags_json.map((h: string) => `#${h}`).join(" ")}
        </p>
      )}
      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          onClick={onApprove}
          className={`text-sm px-2 py-1 rounded border ${
            post.status === "approved"
              ? "bg-green-100 border-green-600 text-green-800"
              : "border-charcoal/20 hover:bg-charcoal/5"
          }`}
        >
          Approve
        </button>
        <button
          type="button"
          onClick={onReject}
          className={`text-sm px-2 py-1 rounded border ${
            post.status === "rejected"
              ? "bg-red-100 border-red-600 text-red-800"
              : "border-charcoal/20 hover:bg-charcoal/5"
          }`}
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-sm px-2 py-1 border border-charcoal/20 rounded hover:bg-charcoal/5"
        >
          Edit caption
        </button>
        <button
          type="button"
          onClick={onRegenerate}
          className="text-sm px-2 py-1 border border-charcoal/20 rounded hover:bg-charcoal/5"
        >
          Regenerate
        </button>
      </div>
    </li>
  );
}
