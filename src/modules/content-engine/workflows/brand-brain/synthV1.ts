import { BrandBrainV1Schema, type BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";
import {
  BRAND_BRAIN_SYNTH_V1_SYSTEM,
  BRAND_BRAIN_SYNTH_V1_USER,
} from "@/modules/content-engine/prompts/brand-brain/synth_v1";
import { getOpenAI } from "@/lib/openai/client";
import { isMockAiEnabled, mockBrandBrainV1 } from "@/modules/content-engine/workflows/ai/mock";

function asStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => String(v).trim()).filter(Boolean);
}

function withFallbackBrandBrain(parsed: any, args: { brandName: string; intakeJson: unknown }) {
  const intake = (args.intakeJson ?? {}) as any;
  const tone = intake?.tone_of_voice ?? {};
  const audience = intake?.audience ?? {};
  const positioning = intake?.positioning ?? {};

  const toneAdjectives = asStringArray(tone?.adjectives);
  const toneDos = asStringArray(tone?.dos);
  const toneDonts = asStringArray(tone?.donts);
  const toneBanned = asStringArray(tone?.banned_phrases);
  const primaryAudience = asStringArray(audience?.primary);
  const secondaryAudience = asStringArray(audience?.secondary);
  const differentiators = asStringArray(intake?.differentiators);
  const tabooTopics = asStringArray(intake?.taboo_topics);

  return {
    ...parsed,
    version: 1,
    brand_summary:
      typeof parsed?.brand_summary === "string" && parsed.brand_summary.trim().length > 0
        ? parsed.brand_summary
        : `A clear, practical brand voice for ${args.brandName}.`,
    positioning: {
      who_we_help:
        parsed?.positioning?.who_we_help ??
        positioning?.who_we_help ??
        "People who want practical, trustworthy guidance.",
      what_we_do:
        parsed?.positioning?.what_we_do ??
        positioning?.what_we_do ??
        "We help turn complexity into clear actions.",
      why_us:
        parsed?.positioning?.why_us ??
        positioning?.why_us ??
        "We combine clarity, consistency, and real-world usefulness.",
    },
    tone_of_voice: {
      adjectives:
        asStringArray(parsed?.tone_of_voice?.adjectives).length > 0
          ? asStringArray(parsed?.tone_of_voice?.adjectives)
          : toneAdjectives.length > 0
            ? toneAdjectives
            : ["clear", "measured", "helpful"],
      dos:
        asStringArray(parsed?.tone_of_voice?.dos).length > 0
          ? asStringArray(parsed?.tone_of_voice?.dos)
          : toneDos.length > 0
            ? toneDos
            : ["Be specific", "Stay practical", "Use plain language"],
      donts:
        asStringArray(parsed?.tone_of_voice?.donts).length > 0
          ? asStringArray(parsed?.tone_of_voice?.donts)
          : toneDonts.length > 0
            ? toneDonts
            : ["Avoid hype", "Avoid jargon-heavy claims", "Avoid vague statements"],
      banned_phrases:
        asStringArray(parsed?.tone_of_voice?.banned_phrases).length > 0
          ? asStringArray(parsed?.tone_of_voice?.banned_phrases)
          : toneBanned,
      british_english:
        typeof parsed?.tone_of_voice?.british_english === "boolean"
          ? parsed.tone_of_voice.british_english
          : true,
    },
    audience: {
      primary:
        asStringArray(parsed?.audience?.primary).length > 0
          ? asStringArray(parsed?.audience?.primary)
          : primaryAudience.length > 0
            ? primaryAudience
            : ["Decision-makers", "Marketing teams"],
      secondary:
        asStringArray(parsed?.audience?.secondary).length > 0
          ? asStringArray(parsed?.audience?.secondary)
          : secondaryAudience.length > 0
            ? secondaryAudience
            : undefined,
    },
    differentiators:
      asStringArray(parsed?.differentiators).length > 0
        ? asStringArray(parsed?.differentiators)
        : differentiators.length > 0
          ? differentiators
          : ["Clear messaging", "Consistent process", "Practical outputs"],
    taboo_topics:
      asStringArray(parsed?.taboo_topics).length > 0
        ? asStringArray(parsed?.taboo_topics)
        : tabooTopics.length > 0
          ? tabooTopics
          : undefined,
  };
}

export async function synthesizeBrandBrainV1(args: {
  brandName: string;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
}): Promise<BrandBrainV1> {
  if (isMockAiEnabled()) {
    return mockBrandBrainV1(args);
  }

  const openai = getOpenAI();

  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: BRAND_BRAIN_SYNTH_V1_SYSTEM },
      { role: "user", content: BRAND_BRAIN_SYNTH_V1_USER(args) },
    ],
    response_format: { type: "json_object" },
    temperature: 0.4,
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) throw new Error("Empty AI response");

  const parsed = JSON.parse(raw);
  const firstPass = BrandBrainV1Schema.safeParse(parsed);
  if (firstPass.success) return firstPass.data;

  const normalized = withFallbackBrandBrain(parsed, args);
  const validated = BrandBrainV1Schema.parse(normalized);
  return validated;
}

