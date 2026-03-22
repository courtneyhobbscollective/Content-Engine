import { z } from "zod";
import { FunnelStageSchema, PlatformSchema } from "@/modules/content-engine/schemas/enums";

export const ContentIdeaFormatSchema = z.enum([
  "image",
  "graphic",
  "carousel",
  "short_video",
  "longform",
]);

export const ContentIdeaStatusSchema = z.enum(["generated", "draft", "active", "archived"]);
export type ContentIdeaFormat = z.infer<typeof ContentIdeaFormatSchema>;
export type ContentIdeaStatus = z.infer<typeof ContentIdeaStatusSchema>;

export const PlanningPeriodTypeSchema = z.enum(["month", "campaign"]);

export const ContentTypeSchema = z.string().min(3).max(80);

// AI output schema (strict) for generating a batch of ideas.
export const ContentIdeaOutputV1Schema = z
  .object({
    version: z.literal(1).default(1),
    pillar_ref: z.object({
      pillar_title: z.string().min(3).max(120),
    }),
    title: z.string().min(3).max(160),
    platform: PlatformSchema,
    funnel_stage: FunnelStageSchema,

    content_type: ContentTypeSchema,
    hook: z.string().min(5).max(260),
    angle: z.string().min(5).max(700),
    brief: z.string().min(10).max(1000),
    rationale: z.string().min(10).max(1200),
    draft_caption: z.string().min(10).max(3000),
    hashtags: z.array(z.string().min(2).max(80)).min(3).max(20),

    suggested_format: ContentIdeaFormatSchema,
    call_to_action: z.string().min(3).max(220),
    priority: z.number().int().min(1).max(10).optional(),

    status: ContentIdeaStatusSchema.optional().default("generated"),
  });

export type ContentIdeaOutputV1 = z.infer<typeof ContentIdeaOutputV1Schema>;

export const ContentIdeaBatchOutputV1Schema = z
  .object({
    version: z.literal(1),
    planning_period_type: PlanningPeriodTypeSchema,
    planning_period_label: z.string().min(4).max(40),
    ideas: z.array(ContentIdeaOutputV1Schema).min(1).max(200),
  });

export type ContentIdeaBatchOutputV1 = z.infer<typeof ContentIdeaBatchOutputV1Schema>;

// Stored DB record schema for rendering and downstream usage.
export const ContentIdeaV1Schema = z
  .object({
    version: z.literal(1).default(1),
    id: z.string().uuid(),

    brand_id: z.string().uuid(),
    batch_id: z.string().uuid(),
    source_strategy_id: z.string().uuid(),

    pillar_id: z.string().uuid(),
    pillar_title: z.string().min(3).max(120),

    planning_period_type: PlanningPeriodTypeSchema,
    planning_period_label: z.string().min(4).max(40),

    title: z.string().min(3).max(160),
    platform: PlatformSchema,
    funnel_stage: FunnelStageSchema,

    content_type: ContentTypeSchema,
    hook: z.string().min(5).max(260),
    angle: z.string().min(5).max(700),
    brief: z.string().min(10).max(1000),
    rationale: z.string().min(10).max(1200).optional(),
    draft_caption: z.string().min(10).max(3000).optional(),
    hashtags: z.array(z.string().min(2).max(80)).min(1).max(20).optional(),

    suggested_format: ContentIdeaFormatSchema,
    call_to_action: z.string().min(3).max(220),
    priority: z.number().int().min(1).max(10).optional(),

    status: ContentIdeaStatusSchema,
    generation_source: z.string().min(1).max(40),
    workflow_key: z.string().min(3).max(120).optional(),
    workflow_version: z.number().int(),

    created_at: z.coerce.date(),
    updated_at: z.coerce.date(),
  })
  .strict();

export type ContentIdeaV1 = z.infer<typeof ContentIdeaV1Schema>;

export const ContentIdeaDetailsV1Schema = z
  .object({
    // Reserve structured content detail for Phase 2 (e.g. hooks/captions per platform).
    // For Phase 1, keep it minimal and schema-bound.
    notes: z.string().max(2000).optional(),
  })
  .strict();

export type ContentIdeaDetailsV1 = z.infer<typeof ContentIdeaDetailsV1Schema>;

