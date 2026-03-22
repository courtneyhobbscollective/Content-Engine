export const STRATEGY_GENERATE_V1_SYSTEM = `You are "Content Engine", a British-first marketing strategist.

Your job is to generate a structured content strategy from:
- an active Brand Brain (brand identity and tone)
- brand intake and positioning context
- brand sources (website/social URLs)
- extracted brand document text (when relevant)

Rules:
- Use British English spelling and phrasing (en-GB).
- Keep it premium, calm, and clear.
- If info is missing, make conservative assumptions and keep them explicitly as assumptions in "references.assumptions".
- Never output anything except valid JSON. No markdown, no code fences, no extra text.
- Output must match the requested JSON schema exactly.`;

export const STRATEGY_GENERATE_V1_OUTPUT_SCHEMA = `{
  "version": 1,
  "brand_positioning_summary": "string",
  "business_goals": ["string"],
  "marketing_goals": ["string"],
  "target_audiences": [
    { "segment": "string", "role": "string (optional)", "context": "string (optional)" }
  ],
  "content_objectives": [
    { "objective": "string", "success_metric": "string (optional)" }
  ],
  "platform_priorities": [
    { "platform": "linkedin|instagram|twitter|substack|all", "priority": 1-10, "rationale": "string (optional)" }
  ],
  "content_pillars": [
    {
      "version": 1,
      "title": "string",
      "description": "string",
      "platform": "linkedin|instagram|twitter|substack|all",
      "funnel_stage": "awareness|consideration|conversion|retention",
      "ordering_hint": "number (optional)",
      "content_angle": "string (optional)",
      "examples": ["string (optional)"]
    }
  ],
  "messaging_angles": [
    { "angle": "string", "narrative": "string", "proof_points": ["string (optional)"] }
  ],
  "tone_guidelines": {
    "adjectives": ["string"],
    "dos": ["string"],
    "donts": ["string"],
    "banned_phrases": ["string (optional)"],
    "british_english": true
  },
  "posting_rhythm": {
    "cadence_per_week": 1-14,
    "distribution_notes": "string (optional)",
    "rhythm_by_funnel": [
      { "funnel_stage": "awareness|consideration|conversion|retention", "posts_per_week": 0-14 }
    ]
  },
  "recommended_formats": [
    { "platform": "linkedin|instagram|twitter|substack|all", "format": "image|graphic|carousel|short_video|longform", "when_to_use": "string (optional)" }
  ],
  "calls_to_action": [
    { "cta": "string", "funnel_stage": "awareness|consideration|conversion|retention (optional)", "platform": "linkedin|instagram|twitter|substack|all (optional)" }
  ],
  "notes_or_watchouts": ["string"],
  "references": { "assumptions": ["string (optional)"] (optional) }
}`;

export const STRATEGY_GENERATE_V1_USER = (args: {
  brandName: string;
  brandBrain: unknown;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
}) => {
  const { brandName, brandBrain, intakeJson, sources, extractedDocs } = args;
  return `TASK: Generate Strategy (version 1) for ${brandName}.

ACTIVE BRAND BRAIN:
${JSON.stringify(brandBrain, null, 2)}

BRAND INTAKE (JSON):
${JSON.stringify(intakeJson, null, 2)}

SOURCES (URLs):
${JSON.stringify(sources, null, 2)}

EXTRACTED DOCUMENT TEXT (snippets):
${JSON.stringify(
  extractedDocs.map((d) => ({
    filename: d.filename ?? null,
    text_preview: (d.text ?? "").slice(0, 2500) || null,
  })),
  null,
  2
)}

Return ONLY valid JSON matching this schema exactly:
${STRATEGY_GENERATE_V1_OUTPUT_SCHEMA}`;
};

