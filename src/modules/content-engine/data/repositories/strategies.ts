import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { StrategyV1 } from "@/modules/content-engine/schemas/strategy";

export async function deactivateActiveStrategies(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("strategies")
    .update({ is_active: false })
    .eq("brand_id", args.brandId)
    .eq("is_active", true);
  if (error) throw error;
}

export async function getActiveStrategy(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("strategies")
    .select("id, json, version, is_active, workflow_key, workflow_version, created_at, ai_run_id, updated_at")
    .eq("brand_id", args.brandId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  return data ?? null;
}

export async function getNextStrategyVersion(args: { brandId: string; workflowKey: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("strategies")
    .select("version")
    .eq("brand_id", args.brandId)
    .eq("workflow_key", args.workflowKey)
    .order("created_at", { ascending: false })
    .limit(1);
  const current = data?.[0]?.version ?? 0;
  return current + 1;
}

export async function insertStrategy(args: {
  brandId: string;
  aiRunId: string;
  workflowKey: string;
  workflowVersion: number;
  version: number;
  strategy: StrategyV1;
  metadata: {
    primaryGoal: string;
    primaryPlatform: string;
    postsPerWeek: number;
    createdBy?: string | null;
  };
}): Promise<{ id: string }> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("strategies")
    .insert({
      brand_id: args.brandId,
      ai_run_id: args.aiRunId,
      version: args.version,
      workflow_key: args.workflowKey,
      workflow_version: args.workflowVersion,
      json: args.strategy as any,
      is_active: true,
      primary_goal: args.metadata.primaryGoal,
      primary_platform: args.metadata.primaryPlatform,
      posts_per_week: args.metadata.postsPerWeek,
      created_by: args.metadata.createdBy ?? null,
    })
    .select("id")
    .single();

  if (error) throw error;
  return { id: data.id as string };
}

