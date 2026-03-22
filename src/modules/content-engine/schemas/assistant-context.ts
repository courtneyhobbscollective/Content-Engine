import { z } from "zod";
import { BrandBrainV1Schema } from "@/modules/content-engine/schemas/brand-brain";
import { StrategyV1Schema } from "@/modules/content-engine/schemas/strategy";
import { ContentIdeaOutputV1Schema } from "@/modules/content-engine/schemas/content-idea";
import { ContentPillarV1Schema } from "@/modules/content-engine/schemas/content-pillar";

const UuidSchema = z.string().uuid();

const ChatRoleSchema = z.enum(["user", "assistant", "system"]);

export const AssistantContextPayloadV1Schema = z
  .object({
    version: z.literal(1),
    workspace: z.object({
      id: UuidSchema,
      name: z.string().min(1).max(120).optional(),
    }),
    brand: z.object({
      id: UuidSchema,
      name: z.string().min(1).max(120),
    }),
    brand_brain: BrandBrainV1Schema,
    strategy: StrategyV1Schema,
    // Usually a selected month; helps ideas stay relevant in the assistant.
    selected_month_label: z.string().min(4).max(40).optional(),
    pillars: z
      .array(
        ContentPillarV1Schema.extend({
          pillar_id: UuidSchema,
        }).strict(),
      )
      .max(30),
    ideas: z
      .array(
        ContentIdeaOutputV1Schema.extend({
          idea_id: UuidSchema,
          pillar_id: UuidSchema,
        }).strict(),
      )
      .max(50),
    chat_history: z
      .array(
        z.object({
          role: ChatRoleSchema,
          content: z.string().min(1).max(12000),
          // Reserved for Phase 2: retrieval metadata (tokens, doc ids, tool results).
          metadata: z
            .object({
              kind: z.string().max(60).optional(),
              tags: z.array(z.string().max(40)).max(10).optional(),
            })
            .strict()
            .optional(),
        }),
      )
      .max(40),
    user_message: z.string().min(1).max(8000),
    // Optional constraints derived from brand brain / workflow config.
    conversation_constraints: z
      .object({
        british_english: z.boolean().optional(),
        banned_phrases: z.array(z.string().min(2).max(80)).max(60).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export type AssistantContextPayloadV1 = z.infer<typeof AssistantContextPayloadV1Schema>;

