import { z } from "zod";

/** AI-inferred suggestions from a website snapshot (OpenAI JSON or mock). */
export const WebsiteScanAiV1Schema = z
  .object({
    brand_summary_suggestion: z.string().max(600).optional(),
    voice_name_suggestion: z.string().max(80).optional(),
    tone_adjectives: z.array(z.string().min(2).max(40)).max(12).optional(),
    tone_dos: z.array(z.string().min(2).max(140)).max(8).optional(),
    tone_donts: z.array(z.string().min(2).max(140)).max(8).optional(),
    who_we_help: z.string().min(3).max(200).optional(),
    what_we_do: z.string().min(3).max(200).optional(),
    why_us: z.string().min(3).max(200).optional(),
    audience_primary: z.array(z.string().min(2).max(80)).max(6).optional(),
    differentiators: z.array(z.string().min(3).max(160)).max(10).optional(),
    color_palette_notes: z.string().max(500).optional(),
    typography_direction: z.string().max(500).optional(),
    imagery_direction: z.string().max(500).optional(),
    confidence: z.enum(["low", "medium", "high"]).optional(),
    limitations: z.string().max(500).optional(),
  })
  .strict();

export type WebsiteScanAiV1 = z.infer<typeof WebsiteScanAiV1Schema>;

/** Snapshot + AI-inferred fields from scanning the brand website during onboarding. */
export const WebsiteScanV1Schema = z
  .object({
    source_url: z.string().url(),
    fetched_at: z.string().min(10).max(64),
    http_status: z.number().int().min(100).max(599).optional(),
    page_title: z.string().max(300).optional(),
    meta_description: z.string().max(600).optional(),
    theme_color: z.string().max(40).optional(),
    og_image_urls: z.array(z.string().max(2000)).max(5).optional(),
    detected_hex_colors: z
      .array(z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/))
      .max(12)
      .optional(),
    font_families_sample: z.array(z.string().max(100)).max(16).optional(),
    page_text_excerpt: z.string().max(15000).optional(),
    /** Optional extra pages fetched from social/profile URLs during onboarding. */
    supplemental_sources: z
      .array(
        z
          .object({
            url: z.string().url(),
            page_title: z.string().max(300).optional(),
            http_status: z.number().int().min(100).max(599).optional(),
            page_text_excerpt: z.string().max(8000).optional(),
          })
          .strict(),
      )
      .max(4)
      .optional(),
    ai: WebsiteScanAiV1Schema.optional(),
  })
  .strict();

export type WebsiteScanV1 = z.infer<typeof WebsiteScanV1Schema>;

export const ToneOfVoiceInputV1Schema = z
  .object({
    adjectives: z.array(z.string().min(2).max(40)).max(12).optional(),
    dos: z.array(z.string().min(2).max(140)).max(20).optional(),
    donts: z.array(z.string().min(2).max(140)).max(20).optional(),
    banned_phrases: z.array(z.string().min(2).max(140)).max(60).optional(),
  })
  .strict()
  .optional();

export const BrandIntakeV1Schema = z
  .object({
    brand_summary: z.string().min(20).max(600).optional(),
    voice_name: z.string().min(2).max(80).optional(),

    positioning: z
      .object({
        who_we_help: z.string().min(3).max(200).optional(),
        what_we_do: z.string().min(3).max(200).optional(),
        why_us: z.string().min(3).max(200).optional(),
      })
      .strict()
      .optional(),

    tone_of_voice: ToneOfVoiceInputV1Schema,

    audience: z
      .object({
        primary: z.array(z.string().min(2).max(80)).min(1).max(6).optional(),
        secondary: z.array(z.string().min(2).max(80)).max(6).optional(),
      })
      .strict()
      .optional(),

    differentiators: z.array(z.string().min(3).max(160)).max(10).optional(),
    taboo_topics: z.array(z.string().min(3).max(160)).max(20).optional(),

    website_scan: WebsiteScanV1Schema.optional(),
  })
  .strict();

export type BrandIntakeV1 = z.infer<typeof BrandIntakeV1Schema>;

