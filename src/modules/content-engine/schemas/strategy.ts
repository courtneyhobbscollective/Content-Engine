import { z } from "zod";
import { FunnelStageSchema, PlatformSchema } from "@/modules/content-engine/schemas/enums";
import { ContentPillarV1Schema } from "@/modules/content-engine/schemas/content-pillar";
import { ContentIdeaFormatSchema } from "@/modules/content-engine/schemas/content-idea";

export const StrategyV1Schema = z
  .object({
    version: z.literal(1).default(1),
    // Required minimum fields (your spec)
    brand_positioning_summary: z.string().min(30).max(1000),
    business_goals: z.array(z.string().min(3).max(220)).min(1).max(12),
    marketing_goals: z.array(z.string().min(3).max(220)).min(1).max(12),
    target_audiences: z
      .array(
        z.object({
          segment: z.string().min(3).max(160),
          role: z.string().min(2).max(160).optional(),
          context: z.string().min(3).max(240).optional(),
        })
      )
      .min(1)
      .max(8),
    content_objectives: z
      .array(
        z.object({
          objective: z.string().min(3).max(220),
          success_metric: z.string().min(3).max(220).optional(),
        })
      )
      .min(1)
      .max(12),
    platform_priorities: z
      .array(
        z.object({
          platform: PlatformSchema,
          priority: z.number().int().min(1).max(10),
          rationale: z.string().min(5).max(300).optional(),
        })
      )
      .min(1)
      .max(6),
    content_pillars: z.array(ContentPillarV1Schema).min(1).max(10),
    messaging_angles: z
      .array(
        z.object({
          angle: z.string().min(3).max(200),
          narrative: z.string().min(10).max(900),
          proof_points: z.array(z.string().min(3).max(220)).max(8).optional(),
        })
      )
      .min(1)
      .max(12),
    tone_guidelines: z
      .object({
        adjectives: z.array(z.string().min(2).max(40)).min(1).max(12),
        dos: z.array(z.string().min(3).max(160)).min(1).max(12),
        donts: z.array(z.string().min(3).max(160)).min(1).max(12),
        banned_phrases: z.array(z.string().min(2).max(140)).max(60).optional(),
        british_english: z.boolean().default(true),
      }),
    posting_rhythm: z
      .object({
        cadence_per_week: z.number().int().min(1).max(14),
        distribution_notes: z.string().min(10).max(600).optional(),
        rhythm_by_funnel: z
          .array(
            z.object({
              funnel_stage: FunnelStageSchema,
              posts_per_week: z.number().int().min(0).max(14),
            })
          )
          .max(4),
      }),
    recommended_formats: z
      .array(
        z.object({
          platform: PlatformSchema,
          format: ContentIdeaFormatSchema,
          when_to_use: z.string().min(5).max(500).optional(),
        })
      )
      .min(1)
      .max(10),
    calls_to_action: z
      .array(
        z.object({
          cta: z.string().min(3).max(220),
          funnel_stage: FunnelStageSchema.optional(),
          platform: PlatformSchema.optional(),
        })
      )
      .min(1)
      .max(8),
    notes_or_watchouts: z.array(z.string().min(3).max(260)).min(0).max(12),

    // Reserve: this helps future analytics/troubleshooting but doesn't have to
    // be used yet. Kept inside the schema for stability.
    references: z
      .object({
        assumptions: z.array(z.string().min(3).max(260)).max(12).optional(),
      })
      .optional(),
  });

export type StrategyV1 = z.infer<typeof StrategyV1Schema>;

