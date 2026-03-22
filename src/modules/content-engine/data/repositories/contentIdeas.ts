import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ContentIdeaOutputV1 } from "@/modules/content-engine/schemas/content-idea";
import type { ContentIdeaV1 } from "@/modules/content-engine/schemas/content-idea";

export async function archiveActiveIdeasForSameStrategyAndPeriod(args: {
  brandId: string;
  strategyId: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  workflowKey: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("content_ideas")
    .update({ status: "archived" })
    .eq("brand_id", args.brandId)
    .eq("source_strategy_id", args.strategyId)
    .eq("planning_period_type", args.planningPeriodType)
    .eq("month_label", args.planningPeriodLabel)
    .eq("workflow_key", args.workflowKey)
    .eq("status", "active");
  if (error) throw error;
}

export async function insertContentIdeas(args: {
  brandId: string;
  batchId: string;
  strategyId: string;
  workflowKey: string;
  workflowVersion: number;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  // Map pillar_title -> pillar_id for strict lineage.
  pillarsByTitle: Record<string, string>;
  // Ideas from AI output.
  ideas: ContentIdeaOutputV1[];
}): Promise<string[]> {
  const supabase = await createServerSupabaseClient();

  const ids: string[] = [];
  for (const idea of args.ideas) {
    const pillarId = args.pillarsByTitle[idea.pillar_ref.pillar_title];
    if (!pillarId) {
      // Strict lineage: fail fast so we don't create orphan ideas.
      throw new Error(`Unknown pillar title in AI output: ${idea.pillar_ref.pillar_title}`);
    }

    const { data, error } = await supabase
      .from("content_ideas")
      .insert({
        brand_id: args.brandId,
        batch_id: args.batchId,
        source_strategy_id: args.strategyId,
        ai_run_id: null,

        pillar_id: pillarId,
        pillar_title: idea.pillar_ref.pillar_title,

        month_label: args.planningPeriodLabel,
        planning_period_type: args.planningPeriodType,

        title: idea.title,
        platform: idea.platform,
        funnel_stage: idea.funnel_stage,

        content_type: idea.content_type,
        hook: idea.hook,
        angle: idea.angle,
        brief: idea.brief,
        format: idea.suggested_format,
        call_to_action: idea.call_to_action,
        priority: idea.priority ?? null,
        details_json: {
          source: "ideas.generate_v1",
          rationale: idea.rationale,
          draft_caption: idea.draft_caption,
          hashtags: idea.hashtags,
        },

        status: "active",
        generation_source: "ai",
        workflow_key: args.workflowKey,
        workflow_version: args.workflowVersion,
      })
      .select("id")
      .single();

    if (error) throw error;
    ids.push(data.id as string);
  }

  return ids;
}

export async function listActiveIdeasForStrategyAndPeriod(args: {
  brandId: string;
  strategyId: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  workflowKey: string;
}): Promise<ContentIdeaV1[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("content_ideas")
    .select(
      `
      id,
      brand_id,
      batch_id,
      source_strategy_id,
      pillar_id,
      pillar_title,
      planning_period_type,
      month_label,
      title,
      platform,
      funnel_stage,
      content_type,
      hook,
      angle,
      brief,
      format,
      call_to_action,
      priority,
      details_json,
      status,
      generation_source,
      workflow_key,
      workflow_version,
      created_at,
      updated_at
      `
    )
    .eq("brand_id", args.brandId)
    .eq("source_strategy_id", args.strategyId)
    .eq("planning_period_type", args.planningPeriodType)
    .eq("month_label", args.planningPeriodLabel)
    .eq("workflow_key", args.workflowKey)
    .eq("status", "active")
    .order("pillar_title", { ascending: true });

  const rows = data ?? [];
  // Map DB column names into schema shape.
  return rows.map((r: any) => ({
    version: 1,
    id: r.id,
    brand_id: r.brand_id,
    batch_id: r.batch_id,
    source_strategy_id: r.source_strategy_id,
    pillar_id: r.pillar_id,
    pillar_title: r.pillar_title,
    planning_period_type: r.planning_period_type,
    planning_period_label: r.month_label,
    title: r.title,
    platform: r.platform,
    funnel_stage: r.funnel_stage,
    content_type: r.content_type,
    hook: r.hook,
    angle: r.angle,
    brief: r.brief,
    suggested_format: r.format,
    call_to_action: r.call_to_action,
    priority: r.priority ?? undefined,
    rationale: r.details_json?.rationale ?? undefined,
    draft_caption: r.details_json?.draft_caption ?? undefined,
    hashtags: Array.isArray(r.details_json?.hashtags) ? r.details_json.hashtags : undefined,
    description: r.description ?? undefined,
    status: r.status,
    generation_source: r.generation_source,
    workflow_key: r.workflow_key,
    workflow_version: r.workflow_version,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
}

