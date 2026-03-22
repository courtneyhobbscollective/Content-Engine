import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function createAiRun(args: {
  workspaceId: string;
  brandId: string | null;
  workflowKey: string;
  inputJson: unknown;
  model?: string;
}): Promise<{ id: string }> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("ai_runs")
    .insert({
      workspace_id: args.workspaceId,
      brand_id: args.brandId,
      workflow_key: args.workflowKey,
      status: "queued",
      input_json: args.inputJson as any,
      model: args.model ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id as string };
}

export async function updateAiRunStatus(args: {
  aiRunId: string;
  status: "queued" | "running" | "succeeded" | "failed" | "cancelled";
  outputJson?: unknown;
  errorJson?: unknown;
}): Promise<void> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("ai_runs")
    .update({
      status: args.status,
      output_json: args.outputJson ? (args.outputJson as any) : undefined,
      error_json: args.errorJson ? (args.errorJson as any) : undefined,
      finished_at: args.status === "succeeded" || args.status === "failed" ? new Date().toISOString() : undefined,
    })
    .eq("id", args.aiRunId);
  if (error) throw error;
}

export async function markAiRunRunning(args: { aiRunId: string }): Promise<void> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("ai_runs")
    .update({
      status: "running",
      started_at: new Date().toISOString(),
    })
    .eq("id", args.aiRunId);
  if (error) throw error;
}

