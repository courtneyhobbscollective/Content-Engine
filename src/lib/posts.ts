"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getActiveBrandPack } from "@/lib/workspace";
import OpenAI from "openai";
import type { BrandPack, DbPost, PostStatus } from "@/types";

export async function getPostsForWorkspace(
  workspaceId: string,
  type?: "proactive" | "reactive"
): Promise<DbPost[]> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("posts")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (type) {
    const { data: genIds } = await supabase
      .from("generations")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("type", type);
    const ids = genIds?.map((g) => g.id) ?? [];
    if (ids.length) query = query.in("generation_id", ids);
    else query = query.eq("generation_id", "00000000-0000-0000-0000-000000000000");
  }

  const { data } = await query;
  return (data ?? []) as DbPost[];
}

export async function updatePostStatus(postId: string, status: PostStatus) {
  const supabase = await createServerSupabaseClient();
  await supabase.from("posts").update({ status }).eq("id", postId);
}

export async function updatePostCaption(postId: string, editedCaption: string) {
  const supabase = await createServerSupabaseClient();
  await supabase.from("posts").update({ edited_caption: editedCaption }).eq("id", postId);
}

export async function getApprovedPosts(workspaceId: string): Promise<DbPost[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("posts")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  return (data ?? []) as DbPost[];
}

export async function regeneratePost(postId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: post } = await supabase.from("posts").select("*").eq("id", postId).single();
  if (!post) return { error: "Post not found" };

  const brandPackRow = await getActiveBrandPack(post.workspace_id);
  const brandPack = brandPackRow?.json as BrandPack | undefined;
  if (!brandPack || !process.env.OPENAI_API_KEY) return { error: "Brand pack or API key missing" };

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const systemPrompt = `You are a content strategist. Follow this brand pack strictly. Output only valid JSON.
Brand pack: ${JSON.stringify(brandPack)}
Never use banned_phrases. Be measured, clear, cross-aisle.`;

  const userPrompt = `Regenerate only the content for this social post. Same platform and asset type.
Platform: ${post.platform}, Asset type: ${post.asset_type}
Current caption (for reference): ${(post.edited_caption ?? post.caption).slice(0, 500)}

Return a JSON object with exactly: { "hook": "...", "caption": "...", "hashtags": ["..."] }`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.6,
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) return { error: "Empty AI response" };
  const parsed = JSON.parse(raw) as { hook?: string; caption?: string; hashtags?: string[] };

  await supabase
    .from("posts")
    .update({
      hook: parsed.hook ?? post.hook,
      caption: parsed.caption ?? post.caption,
      hashtags_json: Array.isArray(parsed.hashtags) ? parsed.hashtags : post.hashtags_json,
      edited_caption: null,
    })
    .eq("id", postId);

  return { ok: true };
}
