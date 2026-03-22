import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ContentPillarV1 } from "@/modules/content-engine/schemas/content-pillar";

export async function archiveActivePillars(args: { brandId: string; workflowKey: string }) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("content_pillars")
    .update({ status: "archived" })
    .eq("brand_id", args.brandId)
    .eq("workflow_key", args.workflowKey)
    .eq("status", "active");
  if (error) throw error;
}

export async function insertContentPillarsFromStrategy(args: {
  brandId: string;
  aiRunId: string;
  workflowKey: string;
  workflowVersion: number;
  createdBy?: string | null;
  pillars: ContentPillarV1[];
}): Promise<string[]> {
  const supabase = await createServerSupabaseClient();

  // Insert sequentially to easily collect ids.
  const ids: string[] = [];
  for (let i = 0; i < args.pillars.length; i++) {
    const p = args.pillars[i];
    const ordering = typeof p.ordering_hint === "number" ? p.ordering_hint : i;
    const { data, error } = await supabase
      .from("content_pillars")
      .insert({
        brand_id: args.brandId,
        ai_run_id: args.aiRunId,
        title: p.title,
        description: p.description,
        ordering,
        platform: p.platform,
        funnel_stage: p.funnel_stage,
        status: "active",
        generation_source: "ai",
        workflow_key: args.workflowKey,
        workflow_version: args.workflowVersion,
        created_by: args.createdBy ?? null,
      })
      .select("id")
      .single();
    if (error) throw error;
    ids.push(data.id as string);
  }

  return ids;
}

