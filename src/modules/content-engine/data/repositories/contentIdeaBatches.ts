import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getNextIdeaBatchVersion(args: {
  brandId: string;
  strategyId: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  workflowKey: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("content_idea_batches")
    .select("version")
    .eq("brand_id", args.brandId)
    .eq("strategy_id", args.strategyId)
    .eq("planning_period_type", args.planningPeriodType)
    .eq("planning_period_label", args.planningPeriodLabel)
    .eq("workflow_key", args.workflowKey)
    .order("version", { ascending: false })
    .limit(1);

  const current = data?.[0]?.version ?? 0;
  return current + 1;
}

export async function insertIdeaBatch(args: {
  brandId: string;
  strategyId: string;
  workflowKey: string;
  workflowVersion: number;
  aiRunId: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  version: number;
  createdBy?: string | null;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("content_idea_batches")
    .insert({
      brand_id: args.brandId,
      strategy_id: args.strategyId,
      workflow_key: args.workflowKey,
      workflow_version: args.workflowVersion,
      ai_run_id: args.aiRunId,
      planning_period_type: args.planningPeriodType,
      planning_period_label: args.planningPeriodLabel,
      version: args.version,
      status: "active",
      created_by: args.createdBy ?? null,
    })
    .select("id")
    .single();

  if (error) throw error;
  return { batchId: data.id as string };
}

export async function deactivateIdeaBatchesForSameStrategyAndPeriod(args: {
  brandId: string;
  strategyId: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  workflowKey: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("content_idea_batches")
    .update({ status: "archived" })
    .eq("brand_id", args.brandId)
    .eq("strategy_id", args.strategyId)
    .eq("planning_period_type", args.planningPeriodType)
    .eq("planning_period_label", args.planningPeriodLabel)
    .eq("workflow_key", args.workflowKey)
    .eq("status", "active");

  if (error) throw error;
}

export async function getActiveIdeaBatch(args: {
  brandId: string;
  strategyId: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  workflowKey: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("content_idea_batches")
    .select("id, version, created_at, updated_at, status")
    .eq("brand_id", args.brandId)
    .eq("strategy_id", args.strategyId)
    .eq("planning_period_type", args.planningPeriodType)
    .eq("planning_period_label", args.planningPeriodLabel)
    .eq("workflow_key", args.workflowKey)
    .eq("status", "active")
    .order("version", { ascending: false })
    .limit(1)
    .single();

  return data ?? null;
}

