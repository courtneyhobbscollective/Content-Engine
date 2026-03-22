import type { WebsiteScanV1 } from "@/modules/content-engine/schemas/brand-intake";
import { WebsiteScanAiV1Schema, WebsiteScanV1Schema } from "@/modules/content-engine/schemas/brand-intake";
import { getOpenAI } from "@/lib/openai/client";
import { fetchWebsiteSnapshotV1, type WebsiteSnapshotV1 } from "@/modules/content-engine/services/crawling/websiteSnapshotV1";
import { isMockAiEnabled, mockWebsiteScanAiV1 } from "@/modules/content-engine/workflows/ai/mock";

const SYSTEM = `You are a senior brand strategist. You receive structured signals extracted from a brand's primary website and optionally from additional public profile URLs (e.g. Instagram, LinkedIn, X) that were fetched as HTML (metadata, colours, font hints, plain text excerpts).
Use the primary website as the main source of truth; use supplemental pages only as supporting context (bios, positioning lines, link-in-bio text).
Infer onboarding field suggestions ONLY from these signals. Do not invent specific awards, metrics, clients, or certifications unless they appear in the excerpt.

CRITICAL — brand_summary_suggestion: write a concise 2–4 sentence summary IN YOUR OWN WORDS. Do NOT paste long verbatim quotes from the page. Paraphrase and synthesise what the brand appears to offer and to whom. Same for positioning lines: interpret, don't copy raw HTML text blocks.
If the excerpt is thin, empty, or looks like a cookie banner / login wall, set confidence to "low" and explain limitations briefly.
Return a single JSON object with this exact shape (all keys optional except you should usually fill at least brand_summary_suggestion and confidence):
{
  "brand_summary_suggestion": string,
  "voice_name_suggestion": string,
  "tone_adjectives": string[],
  "tone_dos": string[],
  "tone_donts": string[],
  "who_we_help": string,
  "what_we_do": string,
  "why_us": string,
  "audience_primary": string[],
  "differentiators": string[],
  "color_palette_notes": string,
  "typography_direction": string,
  "imagery_direction": string,
  "confidence": "low" | "medium" | "high",
  "limitations": string
}
Keep arrays within reasonable length (max 6–10 items). British English is fine but not required.`;

function sanitizeUrlInput(raw: string): string {
  return raw
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/[\r\n]+/g, "");
}

function normalizeUrlArg(raw: string): string {
  let t = sanitizeUrlInput(raw);
  if (!t) return "";
  const schemeMatch = t.match(/^([a-z][a-z0-9+.-]*):\/\//i);
  if (schemeMatch && !/^https?$/i.test(schemeMatch[1])) {
    t = t.slice(schemeMatch[0].length);
  }
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

function snapshotToScanBase(snapshot: WebsiteSnapshotV1): Omit<WebsiteScanV1, "ai" | "supplemental_sources"> {
  return {
    source_url: snapshot.source_url,
    fetched_at: snapshot.fetched_at,
    http_status: snapshot.http_status,
    page_title: snapshot.page_title,
    meta_description: snapshot.meta_description,
    theme_color: snapshot.theme_color,
    og_image_urls: snapshot.og_image_urls.length ? snapshot.og_image_urls : undefined,
    detected_hex_colors: snapshot.detected_hex_colors.length ? snapshot.detected_hex_colors : undefined,
    font_families_sample: snapshot.font_families_sample.length ? snapshot.font_families_sample : undefined,
    page_text_excerpt: snapshot.page_text_excerpt.trim().length ? snapshot.page_text_excerpt : undefined,
  };
}

function truncateExcerpt(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}

function buildUserPayload(main: WebsiteSnapshotV1, supplemental: WebsiteSnapshotV1[]): string {
  const excerptMax = 9000;
  const socialMax = 3500;

  const primary_website = {
    source_url: main.source_url,
    http_status: main.http_status,
    page_title: main.page_title,
    meta_description: main.meta_description,
    theme_color: main.theme_color,
    og_image_urls: main.og_image_urls,
    detected_hex_colors: main.detected_hex_colors,
    font_families_sample: main.font_families_sample,
    page_text_excerpt: truncateExcerpt(main.page_text_excerpt, excerptMax),
  };

  const social_or_profile_pages = supplemental.map((s) => ({
    source_url: s.source_url,
    http_status: s.http_status,
    page_title: s.page_title,
    page_text_excerpt: truncateExcerpt(s.page_text_excerpt, socialMax),
  }));

  return JSON.stringify({ primary_website, social_or_profile_pages }, null, 0);
}

async function synthesizeAiBlock(main: WebsiteSnapshotV1, supplemental: WebsiteSnapshotV1[]): Promise<WebsiteScanV1["ai"]> {
  if (isMockAiEnabled()) {
    return mockWebsiteScanAiV1(main, supplemental);
  }

  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: buildUserPayload(main, supplemental) },
    ],
    response_format: { type: "json_object" },
    temperature: 0.35,
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) {
    return mockWebsiteScanAiV1(main, supplemental);
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    const checked = WebsiteScanAiV1Schema.safeParse(parsed);
    if (checked.success) return checked.data;
  } catch {
    // fall through
  }
  return mockWebsiteScanAiV1(main, supplemental);
}

export type AnalyzeWebsiteScanV1Result =
  | { ok: true; scan: WebsiteScanV1 }
  | { ok: false; error: string };

function isValidHttpUrlString(u: string): boolean {
  try {
    const parsed = new URL(u);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Fetches the primary website plus optional social/profile URLs, merges signals, runs AI (or mock).
 */
export async function analyzeWizardWebPresenceV1(args: {
  websiteUrl: string;
  socialUrls: string[];
}): Promise<AnalyzeWebsiteScanV1Result> {
  const mainUrl = normalizeUrlArg(args.websiteUrl);
  if (!mainUrl || !isValidHttpUrlString(mainUrl)) {
    return { ok: false, error: "Enter a valid website URL first." };
  }

  const main = await fetchWebsiteSnapshotV1({ url: mainUrl });
  if (!main) {
    return {
      ok: false,
      error:
        "We couldn’t read your main website (blocked, timed out, or invalid). You can still continue and fill fields manually.",
    };
  }

  const normalizedSocials = args.socialUrls
    .map((s) => normalizeUrlArg(s))
    .filter((u) => u.length > 0 && isValidHttpUrlString(u))
    .filter((u) => u !== main.source_url && u !== mainUrl)
    .slice(0, 3);

  const supplementalSnapshots: WebsiteSnapshotV1[] = [];
  await Promise.all(
    normalizedSocials.map(async (u) => {
      const snap = await fetchWebsiteSnapshotV1({ url: u });
      if (snap) supplementalSnapshots.push(snap);
    }),
  );

  const supplemental_sources =
    supplementalSnapshots.length > 0
      ? supplementalSnapshots.map((s) => ({
          url: s.source_url,
          page_title: s.page_title,
          http_status: s.http_status,
          page_text_excerpt: s.page_text_excerpt.trim().length
            ? truncateExcerpt(s.page_text_excerpt, 8000)
            : undefined,
        }))
      : undefined;

  const base = { ...snapshotToScanBase(main), supplemental_sources };
  try {
    const ai = await synthesizeAiBlock(main, supplementalSnapshots);
    const parsed = WebsiteScanV1Schema.safeParse({ ...base, ai });
    if (!parsed.success) {
      console.error("[analyzeWizardWebPresenceV1] scan validation failed", parsed.error.flatten());
      return {
        ok: false,
        error:
          "We gathered page data but couldn’t package the scan. Try again, or continue manually—your crawled fields may still appear in Brand Brain after save.",
      };
    }
    return { ok: true, scan: parsed.data };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    console.error("[analyzeWizardWebPresenceV1]", e);
    return {
      ok: false,
      error: `Scan failed (${msg}). You can continue and enter details manually.`,
    };
  }
}

/**
 * Fetches a single URL (primary website only) — used by the optional "Scan website" button.
 */
export async function analyzeWebsiteScanV1(args: { url: string }): Promise<AnalyzeWebsiteScanV1Result> {
  return analyzeWizardWebPresenceV1({ websiteUrl: args.url, socialUrls: [] });
}
