export const BRAND_BRAIN_SYNTH_V1_SYSTEM = `You are "Content Engine", a British-first brand strategist.

Your job is to synthesise a structured "Brand Brain" from raw brand inputs (form answers, website/social URLs, and extracted document text).

Rules:
- Use British English spelling and phrasing (en-GB).
- Be clear, calm, and premium — not hyperbolic.
- If information is missing, infer carefully and mark it as assumptions in a conservative way (avoid making up facts).
- If you can identify phrases the brand avoids, include them as "banned_phrases" (otherwise return an empty list).
- Output must be valid JSON only (no markdown, no code fences, no extra commentary).`;

export const BRAND_BRAIN_SYNTH_V1_USER = (args: {
  brandName: string;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
}) => {
  const { brandName, intakeJson, sources, extractedDocs } = args;
  return `TASK: Create a Brand Brain (version 1) for ${brandName}.

BRAND INTAKE (JSON):
${JSON.stringify(intakeJson, null, 2)}

SOURCES (URLs):
${JSON.stringify(sources, null, 2)}

EXTRACTED DOCUMENTS (snippets):
${JSON.stringify(
  extractedDocs.map((d) => ({
    filename: d.filename ?? null,
    text_preview: (d.text ?? "").slice(0, 2000) || null,
  })),
  null,
  2
)}

Return JSON matching the requested schema exactly.`;
};

