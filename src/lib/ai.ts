import OpenAI from "openai";
import type { BrandPack, ContentPlanConfig, GeneratedOutput } from "@/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

function buildSystemPrompt(brandPack: BrandPack): string {
  return `You are a content strategist generating social and editorial content. You must follow these rules strictly.

BRAND PACK (JSON):
${JSON.stringify(brandPack, null, 2)}

ANTI-IDENTITY RULES:
- Do not invent a specific person's identity or backstory. The voice is the brand voice (${brandPack.voice_name}), not a fictional character.
- Do not use first-person anecdotes that are not grounded in the source material.

TONE:
- Measured, clear, cross-aisle. Use the tone adjectives and do/dont lists from the brand pack.
- Never use any phrase in the banned_phrases list under any circumstance.

OUTPUT:
- You MUST respond with valid JSON only, no markdown code fences or extra text.
- Match the exact JSON schema provided for each task.`;
}

const OUTPUT_SCHEMA = `{
  "month_label": "string (e.g. March 2026)",
  "posts": [
    {
      "platform": "linkedin" | "instagram" | "twitter" | "substack",
      "asset_type": "image" | "graphic" | "carousel" | "short_video" | "longform",
      "pillar": "string (optional, from brand pillars)",
      "hook": "string",
      "caption": "string",
      "hashtags": ["string"],
      "source_section": "string",
      "confidence_score": number 0-100
    }
  ]
}`;

export async function generateProactivePlan(
  brandPack: BrandPack,
  planConfig: ContentPlanConfig,
  essayTitle: string,
  essayText: string,
  monthLabel: string
): Promise<GeneratedOutput> {
  const proactiveCount = Math.floor(
    (planConfig.posts_per_month * planConfig.proactive_percentage) / 100
  );
  const assetMix = planConfig.asset_mix;
  const systemPrompt = buildSystemPrompt(brandPack);

  const userPrompt = `TASK: Generate a monthly content plan from this essay. Output ONLY valid JSON.

CONSTRAINTS:
- Total number of proactive posts: ${proactiveCount}
- Asset mix (approximate percentages): short_video ${assetMix.short_video}%, image ${assetMix.image}%, graphic ${assetMix.graphic}%, carousel ${assetMix.carousel}%, longform ${assetMix.longform}%
- Platforms: use linkedin, instagram, twitter, substack. For Substack include up to 4 longform drafts only; each longform post must have: tl_dr, section_headings (array), cta (subscribe CTA).
- Respect platform_rules from brand pack for hashtag counts and length.

ESSAY TITLE: ${essayTitle}
MONTH LABEL: ${monthLabel}

ESSAY TEXT:
${essayText.slice(0, 120000)}

Respond with this exact JSON shape (no other text):
${OUTPUT_SCHEMA}

For Substack longform posts only, add: "tl_dr", "section_headings" (array of strings), "cta" (string).`;

  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.6,
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) throw new Error("Empty AI response");
  const parsed = JSON.parse(raw) as GeneratedOutput;
  if (!parsed.posts || !Array.isArray(parsed.posts)) throw new Error("Invalid AI response: missing posts array");
  parsed.month_label = parsed.month_label || monthLabel;
  return parsed;
}

export async function generateReactiveSuggestions(
  brandPack: BrandPack,
  planConfig: ContentPlanConfig,
  newsItemsRaw: string,
  monthLabel: string
): Promise<GeneratedOutput> {
  const reactiveCount = Math.floor(
    (planConfig.posts_per_month * planConfig.reactive_percentage) / 100
  );
  const systemPrompt = buildSystemPrompt(brandPack);

  const userPrompt = `TASK: Generate reactive content suggestions from these news items. Output ONLY valid JSON.

CONSTRAINTS:
- Number of reactive suggestions: up to ${reactiveCount}
- Platform: do NOT use substack. Use only linkedin, instagram, twitter.
- Map each suggestion to a pillar/topic from the brand pack pillars: ${brandPack.pillars.join(", ")}.
- Asset mix (approximate): short_video, image, graphic, carousel as per brand platform_rules.

NEWS ITEMS (JSON or plain text):
${newsItemsRaw.slice(0, 30000)}

MONTH LABEL: ${monthLabel}

Respond with this exact JSON shape (no other text):
${OUTPUT_SCHEMA}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.6,
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) throw new Error("Empty AI response");
  const parsed = JSON.parse(raw) as GeneratedOutput;
  if (!parsed.posts || !Array.isArray(parsed.posts)) throw new Error("Invalid AI response: missing posts array");
  parsed.month_label = parsed.month_label || monthLabel;
  return parsed;
}
