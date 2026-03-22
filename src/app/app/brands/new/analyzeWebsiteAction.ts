"use server";

import {
  analyzeWebsiteScanV1,
  analyzeWizardWebPresenceV1,
} from "@/modules/content-engine/workflows/onboarding/analyzeWebsiteScanV1";
import type { WebsiteScanV1 } from "@/modules/content-engine/schemas/brand-intake";

function sanitizeUrlInput(raw: string): string {
  return raw
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/[\r\n]+/g, "");
}

function normalizeWebsiteUrl(raw: string): string {
  let t = sanitizeUrlInput(raw);
  if (!t) return "";
  const schemeMatch = t.match(/^([a-z][a-z0-9+.-]*):\/\//i);
  if (schemeMatch && !/^https?$/i.test(schemeMatch[1])) {
    t = t.slice(schemeMatch[0].length);
  }
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

export type AnalyzeWebsiteForBrandWizardResult =
  | { ok: true; scan: WebsiteScanV1 }
  | { ok: false; error: string };

/**
 * Server action: crawl homepage + synthesize brand hints for the new-brand wizard.
 */
export async function analyzeWebsiteForBrandWizardAction(
  url: string,
): Promise<AnalyzeWebsiteForBrandWizardResult> {
  const normalized = normalizeWebsiteUrl(url);
  if (!normalized) {
    return { ok: false, error: "Enter a website URL first." };
  }
  try {
    const u = new URL(normalized);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return { ok: false, error: "URL must start with http:// or https://" };
    }
  } catch {
    return { ok: false, error: "That doesn’t look like a valid URL." };
  }

  try {
    return await analyzeWebsiteScanV1({ url: normalized });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return { ok: false, error: `Scan failed: ${msg}` };
  }
}

/**
 * Collated crawl: main website + up to three social/profile URLs, then one synthesis pass.
 */
export async function analyzeWizardWebPresenceAction(
  website: string,
  socialUrl1: string,
  socialUrl2: string,
  socialUrl3: string,
): Promise<AnalyzeWebsiteForBrandWizardResult> {
  const normalized = normalizeWebsiteUrl(website);
  if (!normalized) {
    return { ok: false, error: "Enter a website URL first." };
  }
  try {
    const u = new URL(normalized);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return { ok: false, error: "URL must start with http:// or https://" };
    }
  } catch {
    return { ok: false, error: "That doesn’t look like a valid website URL." };
  }

  const socialUrls = [socialUrl1, socialUrl2, socialUrl3]
    .map((s) => s?.trim() ?? "")
    .filter(Boolean);

  try {
    return await analyzeWizardWebPresenceV1({ websiteUrl: normalized, socialUrls });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return { ok: false, error: `Scan failed: ${msg}` };
  }
}
