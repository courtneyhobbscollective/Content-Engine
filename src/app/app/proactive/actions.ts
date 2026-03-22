"use server";

import { getSelectedWorkspaceId } from "@/lib/cookies";
import { getActiveBrandPack, getContentPlan } from "@/lib/workspace";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { generateProactivePlan } from "@/lib/ai";
import type { BrandPack, ContentPlanConfig } from "@/types";

export async function runProactiveGeneration(
  essayTitle: string,
  essayText: string,
  monthLabel: string
) {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) return { error: "No workspace selected" };

  const [brandPackRow, planRow] = await Promise.all([
    getActiveBrandPack(workspaceId),
    getContentPlan(workspaceId),
  ]);
  const brandPack = brandPackRow?.json as BrandPack | undefined;
  const planConfig = (planRow?.json ?? {
    posts_per_month: 30,
    proactive_percentage: 70,
    reactive_percentage: 30,
    asset_mix: { short_video: 40, image: 30, graphic: 20, carousel: 10, longform: 0 },
  }) as ContentPlanConfig;

  if (!brandPack) return { error: "No brand pack. Save one in Brand Pack first." };
  if (!process.env.OPENAI_API_KEY) return { error: "OPENAI_API_KEY not set" };

  const output = await generateProactivePlan(
    brandPack,
    planConfig,
    essayTitle,
    essayText,
    monthLabel
  );

  const supabase = await createServerSupabaseClient();

  const { data: essay } = await supabase
    .from("essays")
    .insert({
      workspace_id: workspaceId,
      title: essayTitle,
      text: essayText.slice(0, 150000),
      month_label: monthLabel,
    })
    .select("id")
    .single();

  const { data: gen } = await supabase
    .from("generations")
    .insert({
      workspace_id: workspaceId,
      type: "proactive",
      input_ref_id: essay?.id ?? null,
      output_json: output,
    })
    .select("id")
    .single();

  if (!gen?.id) return { error: "Failed to save generation" };

  for (const p of output.posts) {
    await supabase.from("posts").insert({
      workspace_id: workspaceId,
      generation_id: gen.id,
      platform: p.platform,
      asset_type: p.asset_type,
      hook: p.hook ?? null,
      caption: p.caption,
      hashtags_json: Array.isArray(p.hashtags) ? p.hashtags : [],
      source_section: p.source_section ?? null,
      confidence_score: p.confidence_score ?? null,
      pillar: p.pillar ?? null,
      status: "pending",
    });
  }

  return { ok: true, generationId: gen.id };
}
