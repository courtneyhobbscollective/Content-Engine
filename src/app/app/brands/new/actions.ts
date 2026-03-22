"use server";

import { redirect } from "next/navigation";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import type { BrandCreateV1Input } from "@/modules/content-engine/schemas/brand-create";
import { BrandCreateV1Schema } from "@/modules/content-engine/schemas/brand-create";
import { WebsiteScanV1Schema } from "@/modules/content-engine/schemas/brand-intake";
import { createBrandWithSourcesAndDocumentsV1 } from "@/modules/content-engine/services/brands/createBrandWithSourcesAndDocumentsV1";

function parseCommaOrNewlineList(raw: FormDataEntryValue | null): string[] {
  if (!raw) return [];
  const s = String(raw).trim();
  if (!s) return [];
  return s
    .split(/[\n,]/g)
    .map((x) => x.trim())
    .filter(Boolean);
}

export async function createBrandAction(formData: FormData) {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) redirect("/app/workspaces/new");

  const social_links = [
    {
      label: formData.get("social1_label") ? String(formData.get("social1_label")) : undefined,
      url: formData.get("social1_url") ? String(formData.get("social1_url")) : "",
    },
    {
      label: formData.get("social2_label") ? String(formData.get("social2_label")) : undefined,
      url: formData.get("social2_url") ? String(formData.get("social2_url")) : "",
    },
    {
      label: formData.get("social3_label") ? String(formData.get("social3_label")) : undefined,
      url: formData.get("social3_url") ? String(formData.get("social3_url")) : "",
    },
  ].filter((x) => x.url.trim().length > 0);

  const audiencePrimary = parseCommaOrNewlineList(formData.get("audience_primary"));
  const audienceSecondary = parseCommaOrNewlineList(formData.get("audience_secondary"));

  const intake: BrandCreateV1Input["intake"] = {
    brand_summary: formData.get("brand_summary") ? String(formData.get("brand_summary")) : undefined,
    voice_name: formData.get("voice_name") ? String(formData.get("voice_name")) : undefined,
    positioning: {
      who_we_help: formData.get("who_we_help") ? String(formData.get("who_we_help")) : undefined,
      what_we_do: formData.get("what_we_do") ? String(formData.get("what_we_do")) : undefined,
      why_us: formData.get("why_us") ? String(formData.get("why_us")) : undefined,
    },
    tone_of_voice: {
      adjectives: parseCommaOrNewlineList(formData.get("tone_adjectives")),
      dos: parseCommaOrNewlineList(formData.get("tone_dos")),
      donts: parseCommaOrNewlineList(formData.get("tone_donts")),
      banned_phrases: parseCommaOrNewlineList(formData.get("tone_banned_phrases")),
    },
    audience:
      audiencePrimary.length || audienceSecondary.length
        ? {
            primary: audiencePrimary.length ? audiencePrimary : undefined,
            secondary: audienceSecondary.length ? audienceSecondary : undefined,
          }
        : undefined,
    differentiators: parseCommaOrNewlineList(formData.get("differentiators")),
    taboo_topics: parseCommaOrNewlineList(formData.get("taboo_topics")),
  };

  const websiteScanRaw = formData.get("website_scan_json");
  if (websiteScanRaw && String(websiteScanRaw).trim()) {
    try {
      const parsed = JSON.parse(String(websiteScanRaw)) as unknown;
      const checked = WebsiteScanV1Schema.safeParse(parsed);
      if (checked.success) {
        intake.website_scan = checked.data;
      }
    } catch {
      // ignore malformed client payload
    }
  }

  // If the user left every positioning/tone/audience field blank, allow schema to handle optionality.
  // Note: Zod strictness means we must ensure we only pass valid structure; optional fields are ok.

  const docs = formData.getAll("documents");
  const files = docs
    .map((d) => d as unknown as File)
    .filter((f) => (f?.size ?? 0) > 0);

  const input: BrandCreateV1Input = {
    name: String(formData.get("name") ?? ""),
    industry: formData.get("industry") ? String(formData.get("industry")) : undefined,
    country: String(formData.get("country") ?? "GB"),
    timezone: String(formData.get("timezone") ?? "Europe/London"),
    primary_language: String(formData.get("primary_language") ?? "en-GB"),
    website: String(formData.get("website") ?? ""),
    social_links,
    intake,
  };

  // Validate early so we fail with predictable errors rather than downstream DB/Ai exceptions.
  try {
    const validated = BrandCreateV1Schema.parse(input);

    const { brandId } = await createBrandWithSourcesAndDocumentsV1({
      workspaceId,
      input: validated,
      files: files.map((f) => ({
        name: f.name,
        type: f.type,
        size: f.size,
        arrayBuffer: () => f.arrayBuffer(),
      })),
    });

    redirect(`/app/brands/${brandId}/welcome`);
  } catch (e) {
    // Next.js `redirect()` throws a special error object. If we swallow it here,
    // we end up with URLs like `?error=NEXT_REDIRECT` and the user sees nothing.
    const anyErr = e as any;
    if (anyErr?.digest === "NEXT_REDIRECT") throw e;
    if (anyErr?.message === "NEXT_REDIRECT") throw e;

    const message = e instanceof Error ? e.message : "Failed to create brand";
    redirect(`/app/brands/new?error=${encodeURIComponent(message)}`);
  }
}

