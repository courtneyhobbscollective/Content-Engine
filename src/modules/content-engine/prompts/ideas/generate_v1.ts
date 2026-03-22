export const IDEAS_GENERATE_V1_SYSTEM = `You are "Content Engine", a British-first marketing strategist.

Your job is to generate high-quality, structured content ideas from:
- an active Strategy (planning guidance)
- the active Brand Brain (tone, positioning)
- active content pillars (what to talk about)
- brand intake data, brand sources, and extracted document text where useful

Rules:
- Use British English spelling and phrasing (en-GB).
- Keep ideas brand-safe, specific, and useful for execution.
- Output ONLY valid JSON. No markdown, no code fences, no extra commentary.
- If information is missing, make conservative assumptions and capture them as part of the brief or angle (not as invented facts).`;

export const IDEAS_GENERATE_V1_OUTPUT_SCHEMA = `{
  "version": 1,
  "planning_period_type": "month" | "campaign",
  "planning_period_label": "string (e.g. March 2026)",
  "ideas": [
    {
      "version": 1,
      "pillar_ref": { "pillar_title": "string" },
      "title": "string",
      "platform": "linkedin|instagram|twitter|substack|all",
      "funnel_stage": "awareness|consideration|conversion|retention",
      "content_type": "string (e.g. framework|opinion|how_to)",
      "hook": "string",
      "angle": "string",
      "brief": "string",
      "rationale": "string (why this idea fits the brand, audience, and pillar)",
      "draft_caption": "string (ready-to-edit draft caption/post body in brand voice)",
      "hashtags": ["string", "string", "string"],
      "suggested_format": "image|graphic|carousel|short_video|longform",
      "call_to_action": "string",
      "priority": 1-10,
      "status": "generated|draft|active|archived"
    }
  ]
}`;

export const IDEAS_GENERATE_V1_USER = (args: {
  brandName: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  strategy: unknown;
  brandBrain: unknown;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
  pillars: Array<{
    id?: string | null;
    title: string;
    platform: "linkedin" | "instagram" | "twitter" | "substack" | "all";
    funnel_stage: "awareness" | "consideration" | "conversion" | "retention";
  }>;
  /** Total ideas for the whole period (across all pillars) */
  totalIdeasTarget: number;
  /** If any value > 0, user asked for a format mix; else AI chooses mix */
  formatQuotas: {
    graphic: number;
    carousel: number;
    short_video: number;
    longform: number;
    image: number;
  };
  formatQuotaSum: number;
}) => {
  const {
    brandName,
    planningPeriodType,
    planningPeriodLabel,
    strategy,
    brandBrain,
    intakeJson,
    sources,
    extractedDocs,
    pillars,
    totalIdeasTarget,
    formatQuotas,
    formatQuotaSum,
  } = args;

  const formatLines =
    formatQuotaSum > 0
      ? `- User target counts by suggested_format (get as close as possible; total ideas must still be ${totalIdeasTarget}):
  - graphic: ${formatQuotas.graphic}
  - carousel: ${formatQuotas.carousel}
  - short_video: ${formatQuotas.short_video}
  - longform: ${formatQuotas.longform}
  - image: ${formatQuotas.image}
  (These sum to ${formatQuotaSum}. If that differs from ${totalIdeasTarget}, scale or blend proportionally.)`
      : `- Choose a sensible suggested_format mix (image|graphic|carousel|short_video|longform) for the brand and platforms.`;

  return `TASK: Generate Content Ideas (version 1) for ${brandName}.

PLANNING PERIOD:
- type: ${planningPeriodType}
- label: ${planningPeriodLabel}

ACTIVE STRATEGY (JSON):
${JSON.stringify(strategy, null, 2)}

ACTIVE BRAND BRAIN (JSON):
${JSON.stringify(brandBrain, null, 2)}

BRAND INTAKE (JSON):
${JSON.stringify(intakeJson, null, 2)}

SOURCES (URLs):
${JSON.stringify(sources, null, 2)}

EXTRACTED DOCUMENT SNIPPETS:
${JSON.stringify(
  extractedDocs.map((d) => ({
    filename: d.filename ?? null,
    text_preview: (d.text ?? "").slice(0, 2500) || null,
  })),
  null,
  2
)}

ACTIVE CONTENT PILLARS:
${JSON.stringify(pillars, null, 2)}

VOLUME & FORMAT:
- Generate exactly ${totalIdeasTarget} ideas in total for this planning period (not per pillar).
- Distribute ideas across pillars: use every pillar at least once when ${totalIdeasTarget} >= ${pillars.length}; otherwise cover as many pillars as possible.
${formatLines}

CONSTRAINTS:
- Each idea MUST include:
  - pillar_ref.pillar_title (use exactly one of the provided pillar titles)
  - title
  - platform (use one of linkedin|instagram|twitter|substack|all; prefer pillar platform)
  - funnel_stage (use pillar funnel_stage)
  - content_type
  - hook
  - angle
  - brief
  - rationale
  - draft_caption
  - hashtags (3-12 tags; no leading # character)
  - suggested_format
  - call_to_action
  - priority (1-10)

- draft_caption MUST be the actual post caption/body text in brand voice.
  - Do NOT include meta text like "Here’s a caption", "direction note", "notes for the user", or bracket placeholders.
  - Do NOT include hashtags inside draft_caption. Keep hashtags only in the 'hashtags' array.

OUTPUT JSON must match this schema exactly:
${IDEAS_GENERATE_V1_OUTPUT_SCHEMA}`;
};

