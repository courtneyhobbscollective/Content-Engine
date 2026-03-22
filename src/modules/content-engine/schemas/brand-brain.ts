import { z } from "zod";

// Phase 1: tolerant of model variance — strip unknown keys, allow shorter lists.
// OpenAI often adds extra fields (e.g. brand_name, voice_name) or returns 1–2 items where we asked for 3+.
export const BrandBrainV1Schema = z.object({
  version: z.literal(1).default(1),
  brand_summary: z.string().min(10),
  positioning: z.object({
    who_we_help: z.string().min(5),
    what_we_do: z.string().min(5),
    why_us: z.string().min(5),
  }),
  tone_of_voice: z.object({
    adjectives: z.array(z.string().min(2)).min(1).max(12),
    dos: z.array(z.string().min(3)).min(1).max(12),
    donts: z.array(z.string().min(3)).min(1).max(12),
    banned_phrases: z.array(z.string().min(2)).max(30).default([]),
    british_english: z.boolean().default(true),
  }),
  audience: z.object({
    primary: z.array(z.string().min(2)).min(1).max(6),
    secondary: z.array(z.string().min(2)).max(6).optional(),
  }),
  differentiators: z.array(z.string().min(3)).min(1).max(10),
  taboo_topics: z.array(z.string().min(2)).max(20).optional(),
  examples: z
    .object({
      on_brand: z.array(z.string().min(10)).max(5).optional(),
      off_brand: z.array(z.string().min(10)).max(5).optional(),
    })
    .optional(),
});

export type BrandBrainV1 = z.infer<typeof BrandBrainV1Schema>;

