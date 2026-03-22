import type { BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";
import { BrandBrainV1Schema } from "@/modules/content-engine/schemas/brand-brain";
import type { StrategyV1 } from "@/modules/content-engine/schemas/strategy";
import { StrategyV1Schema } from "@/modules/content-engine/schemas/strategy";
import type { ContentPillarV1 } from "@/modules/content-engine/schemas/content-pillar";
import type {
  ContentIdeaBatchOutputV1,
  ContentIdeaFormat,
  ContentIdeaOutputV1,
} from "@/modules/content-engine/schemas/content-idea";
import { ContentIdeaBatchOutputV1Schema, ContentIdeaOutputV1Schema } from "@/modules/content-engine/schemas/content-idea";
import type { IdeasGenerationParams } from "@/modules/content-engine/schemas/ideas-generation-params";
import { env } from "@/config/env";
import type { WebsiteScanAiV1 } from "@/modules/content-engine/schemas/brand-intake";
import type { WebsiteSnapshotV1 } from "@/modules/content-engine/services/crawling/websiteSnapshotV1";

function pick<T>(arr: T[], fallback: T): T {
  return arr.length ? arr[0] : fallback;
}

function normalizeList(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === "string") return raw.split(/[\n,]/g).map((x) => x.trim()).filter(Boolean);
  return [];
}

/**
 * Single source of truth with `env()` so this matches `getOpenAI()` / Zod-loaded vars.
 * (Reading only `process.env` here used to disagree when `.env.local` had an empty
 * `OPENAI_API_KEY=` line or an invalid `CONTENT_ENGINE_AI_MODE`, which broke `env()` entirely.)
 */
export function isMockAiEnabled() {
  try {
    const e = env();
    if (e.CONTENT_ENGINE_AI_MODE === "mock") return true;
    const key = e.OPENAI_API_KEY?.trim();
    return !key || key.length < 10;
  } catch {
    const rawMode = process.env.CONTENT_ENGINE_AI_MODE?.toLowerCase()?.trim();
    if (rawMode === "mock" || rawMode === "false" || rawMode === "0") return true;
    const key = process.env.OPENAI_API_KEY?.trim();
    return !key || key.length < 10;
  }
}

/** For UI: whether ideas/brain/strategy will call OpenAI or use local placeholders. */
export function getContentAiMode(): "live" | "mock" {
  return isMockAiEnabled() ? "mock" : "live";
}

function normalizeWs(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function hostLabel(snapshot: WebsiteSnapshotV1): string {
  try {
    return new URL(snapshot.source_url).hostname.replace(/^www\./, "");
  } catch {
    return "this site";
  }
}

function brandLabelFromTitle(snapshot: WebsiteSnapshotV1, host: string): string {
  const raw = snapshot.page_title?.trim();
  if (!raw) return host.split(".")[0] || host;
  const first = raw.split(/[|–—]/)[0]?.trim() ?? raw;
  if (first.length >= 2 && first.length <= 72) return first;
  return host.split(".")[0] || host;
}

function splitSentences(text: string): string[] {
  return normalizeWs(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function firstUsefulSentences(text: string, maxChars: number, minLen = 28): string {
  const sentences = splitSentences(text).filter((s) => {
    if (s.length < minLen) return false;
    if (/cookie|consent|accept all|privacy policy|subscribe to our|skip to content/i.test(s)) return false;
    return true;
  });
  let out = "";
  for (const s of sentences) {
    if (out.length + s.length + 1 > maxChars) break;
    out += (out ? " " : "") + s;
  }
  return out.slice(0, maxChars);
}

function compressMeta(meta: string, max = 260): string {
  const m = normalizeWs(meta);
  if (m.length <= max) return m;
  return `${m.slice(0, max - 1)}…`;
}

/** Paraphrase-lite: third-person framing without dumping raw nav/cookie lines. */
function interpretedSummary(args: {
  brand: string;
  host: string;
  meta?: string;
  bodyExcerpt: string;
  supplemental: WebsiteSnapshotV1[];
}): string {
  const meta = args.meta?.trim();
  const metaFirst = meta ? normalizeWs(meta.split(/[.!?]/)[0] ?? meta) : "";
  const metaUse =
    metaFirst.length >= 35 && !/cookie|subscribe|sign up for news/i.test(metaFirst)
      ? compressMeta(metaFirst, 240)
      : meta && meta.length >= 35 && !/cookie|subscribe|sign up for news/i.test(meta)
        ? compressMeta(meta, 240)
        : "";
  const body = firstUsefulSentences(args.bodyExcerpt, 320);
  const socialBits = args.supplemental
    .map((s) => {
      const t = s.page_title?.trim() || firstUsefulSentences(s.page_text_excerpt, 160);
      return t.length >= 12 ? t : "";
    })
    .filter(Boolean)
    .slice(0, 2);

  const parts: string[] = [];
  if (metaUse) {
    parts.push(
      `${args.brand} (${args.host}) — suggested positioning line derived from public meta (rewrite in your voice): ${metaUse}`,
    );
  } else if (body.length >= 40) {
    parts.push(
      `From visible homepage copy, ${args.brand} appears to emphasise: ${body} Refine—this is an interpretation of public text, not a final claim.`,
    );
  } else {
    parts.push(
      `We only captured light text from ${args.host}. Add a short brand summary here; Brand Brain will improve it once you upload docs.`,
    );
  }
  if (socialBits.length) {
    parts.push(`Supporting profile pages add: ${socialBits.join(" · ")}`);
  }
  return normalizeWs(parts.join(" ")).slice(0, 600);
}

function inferPositioning(meta: string | undefined, body: string, brand: string): { who: string; what: string; why: string } {
  const blob = normalizeWs(`${meta ?? ""} ${body.slice(0, 2000)}`);
  const forYou = blob.match(/\bfor\s+([^.]{8,120})/i);
  const help = blob.match(/\b(?:help|support|empower|enable)s?\s+([^.]{8,160})/i);
  const who = forYou?.[1]?.trim() ?? help?.[1]?.trim();

  const what =
    meta && meta.length >= 40
      ? compressMeta(`The site leads with: ${meta}`, 195)
      : firstUsefulSentences(body, 180).length >= 30
        ? `Public copy highlights: ${firstUsefulSentences(body, 170)}`
        : `Clarify what you sell or deliver—homepage text was too thin to infer safely.`;

  const whyMatch = blob.match(
    /\b(?:trusted|award|since \d{4}|leading|only|#\d|over \d[\d,]*)\b[^.]{0,100}/i,
  );
  const why = whyMatch
    ? `Signals in the copy point to: ${whyMatch[0].trim()}. Add the proof you want to emphasise.`
    : `Sharpen why you’re different—tagline and meta were not enough to infer a single proof point.`;

  const whoLine = who
    ? `People hinted in copy: “${who.slice(0, 90)}${who.length > 90 ? "…" : ""}” — narrow to your real ICP.`
    : `Confirm who you serve — the crawl didn’t surface a clear customer line.`;

  return {
    who: whoLine.slice(0, 200),
    what: what.slice(0, 200),
    why: why.slice(0, 200),
  };
}

function inferAudienceAndDiff(meta: string | undefined, body: string, host: string): {
  audience: string[];
  diffs: string[];
} {
  const blob = normalizeWs(`${meta ?? ""} ${body.slice(0, 1800)}`).toLowerCase();
  const audience: string[] = [];
  if (/\b(sme|small business|founder|startup|enterprise|b2b|b2c|consumer|parent|student)\b/i.test(blob)) {
    const m = blob.match(/\b(sme|small business|founders?|startups?|enterprises?|b2b|b2c|consumers?|parents?|students?)\b/i);
    if (m) audience.push(m[0].replace(/\b\w/g, (c) => c.toUpperCase()));
  }
  if (/\b(uk|united kingdom|london|europe|worldwide|global)\b/i.test(blob)) {
    audience.push("Geographies mentioned on-page (verify)");
  }
  if (audience.length === 0) {
    audience.push(`Visitors to ${host}`, "Prospective customers (confirm)");
  }

  const diffs: string[] = [];
  const years = blob.match(/\b(?:since|est\.?|established)\s*(?:in\s*)?(\d{4})\b/i);
  if (years) diffs.push(`Heritage / timeline cue: ${years[0]}`);
  const num = blob.match(/\b(\d{2,5})\+?\s*(?:customers|clients|users|brands|countries)\b/i);
  if (num) diffs.push(`Scale cue in copy: ${num[0]}`);
  if (diffs.length === 0) {
    diffs.push("Positioning language visible on the homepage (edit to your proof points)", "Brand story as expressed in metadata / hero copy");
  }
  return {
    audience: audience.slice(0, 6).map((s) => s.slice(0, 80)),
    diffs: diffs.slice(0, 10).map((s) => s.slice(0, 160)),
  };
}

/**
 * Offline interpretation when OpenAI isn’t called (mock mode or missing key).
 * Produces suggestions from title/meta/body/social excerpts — not generic product copy.
 */
export function mockWebsiteScanAiV1(
  snapshot: WebsiteSnapshotV1,
  supplemental: WebsiteSnapshotV1[] = [],
): WebsiteScanAiV1 {
  const host = hostLabel(snapshot);
  const brand = brandLabelFromTitle(snapshot, host);
  const meta = snapshot.meta_description?.trim();
  const excerpt = snapshot.page_text_excerpt.replace(/\s+/g, " ").trim();
  const colors = snapshot.detected_hex_colors.slice(0, 6);
  const fonts = snapshot.font_families_sample.slice(0, 4);

  const summary = interpretedSummary({
    brand,
    host,
    meta,
    bodyExcerpt: excerpt,
    supplemental,
  });

  const pos = inferPositioning(meta, excerpt, brand);
  const { audience, diffs } = inferAudienceAndDiff(meta, excerpt, host);

  const confidence: WebsiteScanAiV1["confidence"] =
    excerpt.length > 400 && (meta?.length ?? 0) > 40 ? "medium" : excerpt.length > 120 ? "low" : "low";

  const lim =
    `Offline mode: OPENAI_API_KEY missing or CONTENT_ENGINE_AI_MODE=mock — suggestions are heuristics from crawled text, not a live model.${supplemental.length ? ` Included ${supplemental.length} extra URL(s).` : ""} Add your API key for richer interpretation.`;
  const limitations = lim.length > 500 ? `${lim.slice(0, 497)}…` : lim;

  return {
    brand_summary_suggestion: summary,
    voice_name_suggestion: "Clear, confident, audience-first",
    tone_adjectives: ["Authentic", "Direct", "Professional"],
    tone_dos: ["Ground claims in what appears on your public pages", "Use short sentences", "Name the audience explicitly"],
    tone_donts: ["Paste raw crawl text into customer-facing copy", "Overclaim beyond what the page states", "Assume crawl saw JS-rendered content"],
    who_we_help: pos.who,
    what_we_do: pos.what,
    why_us: pos.why,
    audience_primary: audience,
    differentiators: diffs,
    color_palette_notes:
      colors.length > 0
        ? `Hex samples in HTML/CSS: ${colors.join(", ")} — directional only; confirm with brand guidelines.`
        : "No reliable hex samples in the HTML/CSS we could read.",
    typography_direction:
      fonts.length > 0
        ? `Font-family hints: ${fonts.join(", ")} — verify against your brand kit.`
        : "No font hints extracted; add your primary typefaces.",
    imagery_direction:
      snapshot.og_image_urls.length > 0
        ? `OG/Twitter preview image(s) detected (${snapshot.og_image_urls.length}) — check visual direction there.`
        : "No OG/Twitter preview images in metadata.",
    confidence,
    limitations,
  };
}

export function mockBrandBrainV1(args: {
  brandName: string;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
}): BrandBrainV1 {
  const intake = args.intakeJson as any;

  const voiceName: string = intake?.voice_name ?? "Measured, British-first clarity";
  const positioning = intake?.positioning ?? {};
  const tone = intake?.tone_of_voice ?? {};
  const audience = intake?.audience ?? {};

  const adjectives = normalizeList(tone?.adjectives ?? []) as string[];
  const dos = normalizeList(tone?.dos ?? []) as string[];
  const donts = normalizeList(tone?.donts ?? []) as string[];
  const banned_phrases = normalizeList(tone?.banned_phrases ?? []);

  const primaryAudience = normalizeList(audience?.primary ?? []) as string[];
  const secondaryAudience = normalizeList(audience?.secondary ?? []) as string[];

  const differentiators = normalizeList(intake?.differentiators ?? []);
  const taboo_topics = normalizeList(intake?.taboo_topics ?? []);

  const brain: BrandBrainV1 = {
    version: 1,
    brand_summary: `A calm, premium brand built around ${args.brandName}. It aims to earn trust through clarity, evidence, and consistency across channels.`,
    positioning: {
      who_we_help:
        positioning?.who_we_help ?? `Busy teams and thoughtful operators who want clarity without hype.`,
      what_we_do: positioning?.what_we_do ?? `We help turn messy inputs into structured content plans and brand-safe outputs.`,
      why_us: positioning?.why_us ?? `We combine brand intelligence with disciplined workflows and transparent quality checks.`,
    },
    tone_of_voice: {
      adjectives: adjectives.length >= 3 ? adjectives.slice(0, 12) : ["measured", "clear", "premium", "confident"],
      dos: dos.length >= 3 ? dos.slice(0, 12) : ["Lead with evidence and specifics", "Use short, calm sentences", "Acknowledge tradeoffs"],
      donts:
        donts.length >= 3 ? donts.slice(0, 12) : ["Scream", "Use empty buzzwords", "Punch down or stereotype"],
      banned_phrases: banned_phrases.length ? banned_phrases.slice(0, 30) : [],
      british_english: true,
    },
    audience: {
      primary: primaryAudience.length ? primaryAudience.slice(0, 6) : ["Founders", "Communications leads", "Product marketers"],
      secondary: secondaryAudience.length ? secondaryAudience.slice(0, 6) : undefined,
    },
    differentiators:
      differentiators.length ? differentiators.slice(0, 10) : ["Brand-safe AI", "Guided steps", "Structured outputs"],
    taboo_topics: taboo_topics.length ? taboo_topics.slice(0, 20) : undefined,
    examples: {
      on_brand: [
        `We’re not guessing: we’re synthesising inputs into a strategy you can actually use.`,
        `Here’s what we know, what we don’t, and what we’ll test next.`,
      ].slice(0, 5),
      off_brand: [
        `Everyone knows you should post more.`,
        `This will change your life overnight.`,
      ].slice(0, 5),
    },
  };

  return BrandBrainV1Schema.parse(brain);
}

export function mockStrategyV1(args: {
  brandName: string;
  brandBrain: BrandBrainV1;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
}): StrategyV1 {
  const intake = args.intakeJson as any;

  const contentPillar: ContentPillarV1 = {
    version: 1,
    title: `${args.brandName} principles`,
    description: "A pillar focused on clear reasoning, evidence, and brand-safe messaging.",
    platform: "all",
    funnel_stage: "awareness",
  };

  const primaryAudience = args.brandBrain.audience.primary.length
    ? args.brandBrain.audience.primary
    : ["busy teams", "brand owners"];

  const brainSummary = args.brandBrain.brand_summary;
  const tone = args.brandBrain.tone_of_voice;

  const strategy: StrategyV1 = {
    version: 1,
    brand_positioning_summary: `Strategy anchored in Brand Brain: ${brainSummary}`,
    business_goals: [
      "Establish consistent brand voice across every channel",
      "Reduce content planning time with structured workflows",
      "Increase trust by using evidence-first messaging",
    ],
    marketing_goals: ["Grow brand awareness with high-signal posts", "Improve engagement through coherent narrative"],
    target_audiences: [
      {
        segment: pick(primaryAudience, "brand owners"),
        role: "marketing & communications",
        context: "They need premium clarity without hype.",
      },
    ],
    content_objectives: [
      { objective: "Teach the audience the brand’s framework", success_metric: "Engagement rate and saves" },
      { objective: "Demonstrate disciplined decision-making", success_metric: "Click-through to resources" },
    ],
    platform_priorities: [
      { platform: "linkedin", priority: 8, rationale: "Best for thought leadership and cross-aisle dialogue." },
      { platform: "instagram", priority: 4, rationale: "Supports tone and brand presence." },
      { platform: "twitter", priority: 5, rationale: "Good for short, clear takes." },
    ],
    content_pillars: [contentPillar],
    messaging_angles: [
      {
        angle: "Clarity over noise",
        narrative: "We turn messy inputs into structured thinking that the audience can trust.",
        proof_points: ["Brand-safe tone controls", "Versioned workflows", "Evidence-first outputs"],
      },
      {
        angle: "Decisions you can defend",
        narrative: "Explain tradeoffs openly and show the reasoning behind the content plan.",
      },
    ],
    tone_guidelines: {
      adjectives: tone.adjectives,
      dos: tone.dos,
      donts: tone.donts,
      banned_phrases: tone.banned_phrases,
      british_english: true,
    },
    posting_rhythm: {
      cadence_per_week: 4,
      distribution_notes: "Aim for predictable cadence; keep each post value-dense.",
      rhythm_by_funnel: [
        { funnel_stage: "awareness", posts_per_week: 2 },
        { funnel_stage: "consideration", posts_per_week: 1 },
        { funnel_stage: "conversion", posts_per_week: 1 },
      ],
    },
    recommended_formats: [
      { platform: "linkedin", format: "longform", when_to_use: "For core frameworks and named viewpoints." },
      { platform: "twitter", format: "graphic", when_to_use: "For short proof points and recap threads." },
      { platform: "instagram", format: "carousel", when_to_use: "For tone-led storytelling and summaries." },
    ],
    calls_to_action: [
      { cta: "Save this framework and share it with your team.", funnel_stage: "awareness", platform: "all" },
      { cta: "Try a Brand Brain workflow step and generate your next plan.", funnel_stage: "conversion" },
    ],
    notes_or_watchouts: [
      "Keep claims conservative; distinguish known inputs from assumptions.",
      "Avoid jargon when the audience is new to the domain.",
    ],
    references: intake?.references
      ? undefined
      : {
          assumptions: [
            "Mock strategy assumes a thought-leadership posture; real generation will adjust based on richer intake.",
          ],
        },
  };

  return StrategyV1Schema.parse(strategy);
}

function mockFormatSequence(quotas: IdeasGenerationParams["formatQuotas"], total: number): ContentIdeaFormat[] {
  const order = ["graphic", "carousel", "short_video", "longform", "image"] as const;
  let seq: ContentIdeaFormat[] = [];
  for (const k of order) {
    for (let i = 0; i < quotas[k]; i++) seq.push(k);
  }
  if (seq.length === 0) {
    const rot: ContentIdeaFormat[] = ["graphic", "carousel", "short_video", "longform"];
    return Array.from({ length: total }, (_, i) => rot[i % rot.length]);
  }
  if (seq.length >= total) return seq.slice(0, total);
  return Array.from({ length: total }, (_, i) => seq[i % seq.length]);
}

export function mockContentIdeasV1(args: {
  brandName: string;
  brandBrain: any;
  strategy: any;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  pillars: Array<{
    id?: string | null;
    title: string;
    platform: "linkedin" | "instagram" | "twitter" | "substack" | "all";
    funnel_stage: "awareness" | "consideration" | "conversion" | "retention";
  }>;
  generation: IdeasGenerationParams;
}): ContentIdeaBatchOutputV1 {
  const { planningPeriodType, planningPeriodLabel, pillars, generation } = args;
  const n = generation.totalIdeas;
  const formats = mockFormatSequence(generation.formatQuotas, n);

  const ideas: ContentIdeaOutputV1[] = [];
  for (let idx = 0; idx < n; idx++) {
    const pillar = pillars[idx % Math.max(pillars.length, 1)];
    const i = idx % 2;
    const fmt = formats[idx] ?? "graphic";
    const suggestion: ContentIdeaOutputV1 = ContentIdeaOutputV1Schema.parse({
      version: 1,
      pillar_ref: { pillar_title: pillar.title },
      title: `${pillar.title}: ${i === 0 ? "a framework" : "a crisp viewpoint"}`,
      platform: pillar.platform === "all" ? "linkedin" : pillar.platform,
      funnel_stage: pillar.funnel_stage,
      content_type: i === 0 ? "framework" : "opinion",
      hook: i === 0 ? "Start with the decision, not the deadline." : "Clarity beats volume every time.",
      angle: `Use ${pillar.title} to create brand-safe, evidence-led messaging in ${planningPeriodLabel}.`,
      brief:
        "A high-signal idea that stays aligned to brand tone and targets the right funnel stage. Short supporting notes included for execution.",
      rationale:
        "This is aligned to the active pillar, keeps the approved tone, and gives the audience a practical takeaway worth saving.",
      draft_caption:
        i === 0
          ? `When deadlines pile up, clarity wins.\n\nTry this ${pillar.title.toLowerCase()} framework:\n1) Define the decision\n2) Align on evidence\n3) Publish one clear takeaway\n\nSmall, consistent improvements beat random bursts.\n\nWould this help your team plan next month’s content?`
          : `A strong viewpoint for ${planningPeriodLabel}: consistency is a strategy, not just a schedule.\n\nIf your content feels scattered, anchor each post to one pillar and one audience outcome.\n\nThat simple shift makes output more useful and more on-brand.\n\nWhat pillar are you leading with this month?`,
      hashtags: [
        "contentstrategy",
        "brandmarketing",
        pillar.title.toLowerCase().replace(/[^a-z0-9]+/g, ""),
        "marketingops",
        "thoughtleadership",
      ].filter(Boolean),
      suggested_format: fmt,
      call_to_action: i === 0 ? "Save the framework and revisit when planning." : "Follow for the next take in this series.",
      priority: Math.max(1, Math.min(10, 8 - (idx % 6))),
      status: "generated",
    });
    ideas.push(suggestion);
  }

  return ContentIdeaBatchOutputV1Schema.parse({
    version: 1,
    planning_period_type: planningPeriodType,
    planning_period_label: planningPeriodLabel,
    ideas,
  });
}

