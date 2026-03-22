import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";

export async function deactivateActiveBrandBrains(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("brand_brains")
    .update({ is_active: false })
    .eq("brand_id", args.brandId)
    .eq("is_active", true);
  if (error) throw error;
}

export async function insertBrandBrain(args: {
  brandId: string;
  aiRunId: string;
  workflowKey: string;
  workflowVersion: number;
  brain: BrandBrainV1;
}): Promise<{ id: string }> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("brand_brains")
    .insert({
      brand_id: args.brandId,
      ai_run_id: args.aiRunId,
      version: 1,
      workflow_key: args.workflowKey,
      workflow_version: args.workflowVersion,
      json: args.brain as any,
      is_active: true,
    })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id as string };
}

export async function getActiveBrandBrain(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brand_brains")
    .select("id, json, version, is_active, workflow_key, workflow_version, created_at")
    .eq("brand_id", args.brandId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  return data ?? null;
}

