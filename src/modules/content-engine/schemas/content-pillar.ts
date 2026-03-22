import { z } from "zod";
import { FunnelStageSchema, PlatformSchema } from "@/modules/content-engine/schemas/enums";

export const ContentPillarV1Schema = z
  .object({
    version: z.literal(1).default(1),
    title: z.string().min(3).max(120),
    description: z.string().min(10).max(500),
    platform: PlatformSchema,
    funnel_stage: FunnelStageSchema,
    ordering_hint: z.number().int().min(0).max(100).optional(),
    content_angle: z.string().min(10).max(500).optional(),
    examples: z.array(z.string().min(10).max(240)).max(6).optional(),
  });

export type ContentPillarV1 = z.infer<typeof ContentPillarV1Schema>;

export const ContentPillarDetailsV1Schema = ContentPillarV1Schema.extend({
  // Reserve for future richer structured pillar detail.
  version: z.literal(1),
});

