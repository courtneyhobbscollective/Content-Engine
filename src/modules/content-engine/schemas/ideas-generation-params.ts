import { z } from "zod";

export const IDEA_FORMAT_KEYS = ["graphic", "carousel", "short_video", "longform", "image"] as const;
export type IdeaFormatQuotaKey = (typeof IDEA_FORMAT_KEYS)[number];

export const IdeasGenerationParamsSchema = z.object({
  /** Total posts/assets for the planning period */
  totalIdeas: z.coerce
    .number()
    .transform((n) => Math.min(80, Math.max(4, Math.trunc(Number.isFinite(n) ? n : 12)))),
  /** Per-format targets; all zero means “AI decides mix” */
  formatQuotas: z.object({
    graphic: z.coerce.number().transform((n) => Math.min(60, Math.max(0, Math.trunc(Number.isFinite(n) ? n : 0)))),
    carousel: z.coerce.number().transform((n) => Math.min(60, Math.max(0, Math.trunc(Number.isFinite(n) ? n : 0)))),
    short_video: z.coerce.number().transform((n) => Math.min(60, Math.max(0, Math.trunc(Number.isFinite(n) ? n : 0)))),
    longform: z.coerce.number().transform((n) => Math.min(60, Math.max(0, Math.trunc(Number.isFinite(n) ? n : 0)))),
    image: z.coerce.number().transform((n) => Math.min(60, Math.max(0, Math.trunc(Number.isFinite(n) ? n : 0)))),
  }),
});

export type IdeasGenerationParams = z.infer<typeof IdeasGenerationParamsSchema>;

export function parseIdeasGenerationFromFormData(formData: FormData): IdeasGenerationParams {
  const num = (name: string, fallback: number) => {
    const raw = formData.get(name);
    if (raw === null || raw === "") return fallback;
    const v = Number(raw);
    return Number.isFinite(v) ? v : fallback;
  };

  return IdeasGenerationParamsSchema.parse({
    totalIdeas: num("totalIdeas", 12),
    formatQuotas: {
      graphic: num("fmt_graphic", 0),
      carousel: num("fmt_carousel", 0),
      short_video: num("fmt_short_video", 0),
      longform: num("fmt_longform", 0),
      image: num("fmt_image", 0),
    },
  });
}

export function formatQuotaSum(q: IdeasGenerationParams["formatQuotas"]): number {
  return IDEA_FORMAT_KEYS.reduce((s, k) => s + q[k], 0);
}
