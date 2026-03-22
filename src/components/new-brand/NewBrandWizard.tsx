"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { createBrandAction } from "@/app/app/brands/new/actions";
import {
  analyzeWebsiteForBrandWizardAction,
  analyzeWizardWebPresenceAction,
} from "@/app/app/brands/new/analyzeWebsiteAction";
import type { WebsiteScanV1 } from "@/modules/content-engine/schemas/brand-intake";
import { WizardShell } from "@/components/wizard/WizardShell";
import { FlowStageChips } from "@/components/wizard/FlowStageChips";

type SocialRow = { label: string; url: string };

type WizardFormState = {
  name: string;
  industry: string;
  country: string;
  timezone: string;
  primary_language: string;
  website: string;
  socials: SocialRow[];
  brand_summary: string;
  voice_name: string;
  who_we_help: string;
  what_we_do: string;
  why_us: string;
  tone_adjectives: string;
  tone_dos: string;
  tone_donts: string;
  tone_banned_phrases: string;
  audience_primary: string;
  audience_secondary: string;
  differentiators: string;
  taboo_topics: string;
};

const initialState: WizardFormState = {
  name: "",
  industry: "",
  country: "GB",
  timezone: "Europe/London",
  primary_language: "en-GB",
  website: "",
  socials: [
    { label: "", url: "" },
    { label: "", url: "" },
    { label: "", url: "" },
  ],
  brand_summary: "",
  voice_name: "",
  who_we_help: "",
  what_we_do: "",
  why_us: "",
  tone_adjectives: "",
  tone_dos: "",
  tone_donts: "",
  tone_banned_phrases: "",
  audience_primary: "",
  audience_secondary: "",
  differentiators: "",
  taboo_topics: "",
};

const STEP_KEYS = [
  "intro",
  "name",
  "industry",
  "location",
  "website",
  "socials",
  "story",
  "positioning",
  "tone",
  "audience",
  "documents",
] as const;

type StepKey = (typeof STEP_KEYS)[number];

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

function isValidHttpUrl(s: string): boolean {
  const n = normalizeWebsiteUrl(s);
  if (!n) return false;
  try {
    const u = new URL(n);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function buildFormData(state: WizardFormState, files: File[], websiteScanJson: string): FormData {
  const fd = new FormData();
  fd.set("name", state.name.trim());
  fd.set("industry", state.industry.trim());
  fd.set("country", state.country.trim() || "GB");
  fd.set("timezone", state.timezone.trim() || "Europe/London");
  fd.set("primary_language", state.primary_language.trim() || "en-GB");
  fd.set("website", normalizeWebsiteUrl(state.website));

  state.socials.forEach((s, i) => {
    fd.set(`social${i + 1}_label`, s.label.trim());
    fd.set(`social${i + 1}_url`, s.url.trim());
  });

  fd.set("brand_summary", state.brand_summary);
  fd.set("voice_name", state.voice_name);
  fd.set("who_we_help", state.who_we_help);
  fd.set("what_we_do", state.what_we_do);
  fd.set("why_us", state.why_us);
  fd.set("tone_adjectives", state.tone_adjectives);
  fd.set("tone_dos", state.tone_dos);
  fd.set("tone_donts", state.tone_donts);
  fd.set("tone_banned_phrases", state.tone_banned_phrases);
  fd.set("audience_primary", state.audience_primary);
  fd.set("audience_secondary", state.audience_secondary);
  fd.set("differentiators", state.differentiators);
  fd.set("taboo_topics", state.taboo_topics);

  if (websiteScanJson.trim().length > 0) {
    fd.set("website_scan_json", websiteScanJson);
  }

  for (const f of files) {
    fd.append("documents", f);
  }
  return fd;
}

/** Client-side hints aligned with BrandIntakeV1Schema (optional fields). */
function validateOptionalIntake(state: WizardFormState): string | null {
  const bs = state.brand_summary.trim();
  if (bs.length > 0 && bs.length < 20) {
    return "Brand summary must be at least 20 characters, or leave it blank.";
  }
  const vn = state.voice_name.trim();
  if (vn.length === 1) {
    return "Voice phrase must be at least 2 characters, or leave it blank.";
  }
  const pos: [string, string][] = [
    ["Who you help", state.who_we_help],
    ["What you do", state.what_we_do],
    ["Why you", state.why_us],
  ];
  for (const [label, v] of pos) {
    const t = v.trim();
    if (t.length > 0 && t.length < 3) {
      return `${label} must be at least 3 characters, or leave it blank.`;
    }
  }
  return null;
}

/** Prefill wizard fields from AI / mock suggestions — only when the user left a field empty. */
function applyWebsiteScanToForm(prev: WizardFormState, scan: WebsiteScanV1): WizardFormState {
  const ai = scan.ai;
  if (!ai) return prev;

  const mergeText = (current: string, suggestion?: string) =>
    current.trim().length > 0 ? current : (suggestion?.trim() ?? current);

  const mergeList = (current: string, suggestions?: string[]) => {
    if (current.trim().length > 0) return current;
    if (!suggestions?.length) return current;
    return suggestions.join(", ");
  };

  return {
    ...prev,
    brand_summary: mergeText(prev.brand_summary, ai.brand_summary_suggestion),
    voice_name: mergeText(prev.voice_name, ai.voice_name_suggestion),
    who_we_help: mergeText(prev.who_we_help, ai.who_we_help),
    what_we_do: mergeText(prev.what_we_do, ai.what_we_do),
    why_us: mergeText(prev.why_us, ai.why_us),
    tone_adjectives: mergeList(prev.tone_adjectives, ai.tone_adjectives),
    tone_dos: mergeList(prev.tone_dos, ai.tone_dos),
    tone_donts: mergeList(prev.tone_donts, ai.tone_donts),
    audience_primary: mergeList(prev.audience_primary, ai.audience_primary),
    differentiators: mergeList(prev.differentiators, ai.differentiators),
  };
}

function stepLabel(key: StepKey): string {
  const labels: Record<StepKey, string> = {
    intro: "Start",
    name: "Name",
    industry: "Industry",
    location: "Location",
    website: "Website",
    socials: "Social",
    story: "Story",
    positioning: "Positioning",
    tone: "Tone",
    audience: "Audience",
    documents: "Files",
  };
  return labels[key];
}

export function NewBrandWizard({ initialError }: { initialError?: string }) {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<WizardFormState>(initialState);
  const [files, setFiles] = useState<File[]>([]);
  const [isPending, startTransition] = useTransition();
  const [websiteTouched, setWebsiteTouched] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [websiteScanJson, setWebsiteScanJson] = useState("");
  const [websiteScanForUrl, setWebsiteScanForUrl] = useState("");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSuccessHint, setScanSuccessHint] = useState<string | null>(null);
  const [navBusy, setNavBusy] = useState(false);
  const [websiteContinueHint, setWebsiteContinueHint] = useState<string | null>(null);
  const [postSocialsBanner, setPostSocialsBanner] = useState<null | { variant: "success" | "warning"; text: string }>(
    null,
  );

  const stepKey = STEP_KEYS[step];
  const totalSteps = STEP_KEYS.length - 1; // exclude intro from denominator for bar
  const progress = step <= 0 ? 0 : Math.round((step / totalSteps) * 100);

  /** Used where we still need a simple gate (e.g. submit). Website step uses handleContinue for clearer errors. */
  const canProceed = useMemo(() => {
    switch (stepKey) {
      case "intro":
        return true;
      case "name":
        return state.name.trim().length >= 2;
      case "industry":
      case "location":
      case "socials":
      case "story":
      case "positioning":
      case "tone":
      case "audience":
      case "documents":
        return true;
      case "website":
        return isValidHttpUrl(state.website);
      default:
        return true;
    }
  }, [stepKey, state.name, state.website]);

  const continueDisabled = useMemo(() => {
    if (navBusy) return true;
    if (stepKey === "name") return state.name.trim().length < 2;
    return false;
  }, [navBusy, stepKey, state.name]);

  const goNext = useCallback(() => {
    if (!canProceed) return;
    setClientError(null);
    setStep((s) => Math.min(s + 1, STEP_KEYS.length - 1));
  }, [canProceed]);

  const handleContinue = useCallback(async () => {
    setWebsiteContinueHint(null);

    if (stepKey === "name" && state.name.trim().length < 2) {
      return;
    }

    if (stepKey === "website") {
      const cleaned = sanitizeUrlInput(state.website);
      if (cleaned !== state.website) {
        setState((p) => ({ ...p, website: cleaned }));
      }
      const norm = normalizeWebsiteUrl(cleaned);
      if (!norm) {
        setWebsiteTouched(true);
        setWebsiteContinueHint("Add your main website URL to continue (for example yourbrand.com).");
        return;
      }
      if (!isValidHttpUrl(cleaned)) {
        setWebsiteTouched(true);
        setWebsiteContinueHint(
          "That doesn’t look like a valid URL. Try yourbrand.com or https://www.yourbrand.com — we’ll fix https:// for you.",
        );
        return;
      }
      setClientError(null);
      setStep((s) => Math.min(s + 1, STEP_KEYS.length - 1));
      return;
    }

    if (stepKey === "socials") {
      if (!isValidHttpUrl(state.website)) {
        setWebsiteContinueHint("Your website URL isn’t valid anymore—go back one step and fix it.");
        return;
      }
      setNavBusy(true);
      setPostSocialsBanner(null);
      setClientError(null);
      try {
        const s = state.socials;
        const res = await analyzeWizardWebPresenceAction(
          state.website,
          s[0]?.url ?? "",
          s[1]?.url ?? "",
          s[2]?.url ?? "",
        );
        if (res.ok) {
          setWebsiteScanJson(JSON.stringify(res.scan));
          setWebsiteScanForUrl(normalizeWebsiteUrl(state.website));
          setState((prev) => applyWebsiteScanToForm(prev, res.scan));
          const lim = res.scan.ai?.limitations?.trim();
          const base =
            "We pulled text from your website and any social links we could read—review Story and Tone next (only empty fields were filled).";
          setPostSocialsBanner({
            variant: "success",
            text:
              lim && lim.length > 0
                ? `${base}\n\n${lim.length > 400 ? `${lim.slice(0, 400)}…` : lim}`
                : base,
          });
        } else {
          setPostSocialsBanner({ variant: "warning", text: res.error });
        }
      } catch {
        setPostSocialsBanner({
          variant: "warning",
          text: "We couldn’t finish the automatic scan—you can still continue and type details manually.",
        });
      } finally {
        setNavBusy(false);
        setStep((s) => Math.min(s + 1, STEP_KEYS.length - 1));
      }
      return;
    }

    if (!canProceed) return;
    setClientError(null);
    setStep((s) => Math.min(s + 1, STEP_KEYS.length - 1));
  }, [canProceed, state.name, state.socials, state.website, stepKey]);

  const goBack = useCallback(() => {
    setClientError(null);
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const updateSocial = (index: number, field: keyof SocialRow, value: string) => {
    setState((prev) => {
      const socials = [...prev.socials];
      socials[index] = { ...socials[index], [field]: value };
      return { ...prev, socials };
    });
  };

  const onSubmit = () => {
    setClientError(null);
    const intakeErr = validateOptionalIntake(state);
    if (intakeErr) {
      setClientError(intakeErr);
      return;
    }
    const fd = buildFormData(state, files, websiteScanJson);
    startTransition(() => {
      void createBrandAction(fd);
    });
  };

  const handleScanWebsite = useCallback(async () => {
    setScanError(null);
    setScanSuccessHint(null);
    if (!isValidHttpUrl(state.website)) {
      setScanError("Enter a valid URL first (we’ll add https:// if needed).");
      return;
    }
    const normalized = normalizeWebsiteUrl(state.website);
    setScanLoading(true);
    try {
      const res = await analyzeWebsiteForBrandWizardAction(state.website);
      if (!res.ok) {
        setScanError(res.error);
        return;
      }
      setWebsiteScanJson(JSON.stringify(res.scan));
      setWebsiteScanForUrl(normalized);
      setState((prev) => applyWebsiteScanToForm(prev, res.scan));
      setScanSuccessHint(
        "We read your public homepage and filled empty fields—review Story, Positioning, Tone, and Audience next.",
      );
    } finally {
      setScanLoading(false);
    }
  }, [state.website]);

  const inputClass =
    "mt-3 w-full rounded-2xl border-2 border-charcoal/10 bg-white px-5 py-4 text-lg text-charcoal shadow-sm transition-all duration-200 placeholder:text-charcoal/35 focus:border-brass focus:outline-none focus:ring-4 focus:ring-brass/15";

  const labelClass = "block text-sm font-medium text-charcoal/55 uppercase tracking-wide";

  return (
    <WizardShell
      animateKey={`${stepKey}-${step}`}
      progress={step <= 0 ? null : progress}
      progressHint={step <= 0 ? undefined : `${progress}%`}
      topBanner={
        initialError ? (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {initialError}
          </div>
        ) : undefined
      }
    >
      {stepKey === "intro" ? (
            <div className="space-y-8 text-center">
              <FlowStageChips
                stages={[
                  { label: "Brand setup" },
                  { label: "Brand Brain" },
                  { label: "Strategy" },
                  { label: "Ideas" },
                ]}
              />
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">New brand</p>
              <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
                Let&apos;s add your brand—
                <span className="text-charcoal/70"> one easy question at a time.</span>
              </h1>
              <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
                Takes a few minutes. You can skip optional steps. We&apos;ll use this to power your Brand Brain.
              </p>
              <button
                type="button"
                onClick={goNext}
                className="mt-4 inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90 active:scale-[0.98]"
              >
                Get started
              </button>
            </div>
          ) : null}

          {stepKey === "name" ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
                Question 1 of {totalSteps}
              </p>
              <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">
                What&apos;s the brand called?
              </h2>
              <p className="text-charcoal/55 text-base pt-1">Use the name customers know you by.</p>
              <input
                autoFocus
                value={state.name}
                onChange={(e) => setState((p) => ({ ...p, name: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleContinue();
                  }
                }}
                className={inputClass}
                placeholder="e.g. Northbank Coffee"
                aria-label="Brand name"
              />
            </div>
          ) : null}

          {stepKey === "industry" ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Optional</p>
              <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">
                What industry are you in?
              </h2>
              <p className="text-charcoal/55 text-base pt-1">Skip if you&apos;d rather not say.</p>
              <input
                autoFocus
                value={state.industry}
                onChange={(e) => setState((p) => ({ ...p, industry: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleContinue();
                  }
                }}
                className={inputClass}
                placeholder="e.g. Hospitality, SaaS, Retail"
              />
            </div>
          ) : null}

          {stepKey === "location" ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Almost there</p>
                <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug mt-1">
                  Where is the brand based?
                </h2>
                <p className="text-charcoal/55 text-base pt-2">Defaults work for many UK teams—tweak if needed.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <label className="block">
                  <span className={labelClass}>Country</span>
                  <input
                    value={state.country}
                    onChange={(e) => setState((p) => ({ ...p, country: e.target.value }))}
                    className={inputClass}
                    placeholder="GB"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className={labelClass}>Timezone</span>
                  <input
                    value={state.timezone}
                    onChange={(e) => setState((p) => ({ ...p, timezone: e.target.value }))}
                    className={inputClass}
                    placeholder="Europe/London"
                  />
                </label>
                <label className="block sm:col-span-3">
                  <span className={labelClass}>Primary language</span>
                  <input
                    value={state.primary_language}
                    onChange={(e) => setState((p) => ({ ...p, primary_language: e.target.value }))}
                    className={inputClass}
                    placeholder="en-GB"
                  />
                </label>
              </div>
            </div>
          ) : null}

          {stepKey === "website" ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Important</p>
              <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">
                What&apos;s your main website?
              </h2>
              <p className="text-charcoal/55 text-base pt-1">
                We&apos;ll use this in your Brand Brain and sources. After you add social links (next step),{" "}
                <span className="font-medium text-charcoal/70">Continue</span> will scan your site plus any profile URLs
                we can read and pre-fill empty fields.
              </p>
              <input
                autoFocus
                value={state.website}
                onChange={(e) => {
                  setWebsiteTouched(true);
                  const next = e.target.value;
                  const nextNorm = normalizeWebsiteUrl(next);
                  setState((p) => ({ ...p, website: next }));
                  if (websiteScanForUrl && nextNorm !== websiteScanForUrl) {
                    setWebsiteScanJson("");
                    setWebsiteScanForUrl("");
                    setScanSuccessHint(null);
                    setScanError(null);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleContinue();
                  }
                }}
                className={`${inputClass} ${websiteTouched && state.website && !isValidHttpUrl(state.website) ? "border-red-300 focus:border-red-400 focus:ring-red-100" : ""}`}
                placeholder="yourbrand.com or https://…"
                inputMode="url"
                aria-label="Website URL"
                aria-invalid={websiteTouched && Boolean(state.website) && !isValidHttpUrl(state.website)}
              />
              {websiteTouched && state.website && !isValidHttpUrl(state.website) ? (
                <p className="text-sm text-red-700 mt-2">Enter a valid URL (we&apos;ll add https:// if needed).</p>
              ) : null}
              {websiteContinueHint ? (
                <p className="text-sm text-amber-900 mt-2 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3">
                  {websiteContinueHint}
                </p>
              ) : null}
              <div className="mt-5 flex flex-col sm:flex-row gap-3 sm:items-center">
                <button
                  type="button"
                  onClick={() => void handleScanWebsite()}
                  disabled={!isValidHttpUrl(state.website) || scanLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-charcoal/15 bg-white px-6 py-3 text-sm font-semibold text-charcoal shadow-sm transition-all hover:border-brass/40 hover:bg-brass/5 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {scanLoading ? (
                    <>
                      <span className="h-4 w-4 border-2 border-charcoal/25 border-t-charcoal rounded-full animate-spin" />
                      Scanning site…
                    </>
                  ) : (
                    "Scan website"
                  )}
                </button>
                <p className="text-sm text-charcoal/50 leading-snug max-w-xl">
                  Optional early preview: same signals as the automatic run after social links. Many sites block bots or
                  need JavaScript; results are best-effort.
                </p>
              </div>
              {scanError ? (
                <p className="text-sm text-red-700 mt-3 rounded-xl bg-red-50 border border-red-100 px-4 py-3">{scanError}</p>
              ) : null}
              {scanSuccessHint ? (
                <p className="text-sm text-emerald-900 mt-3 rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3">
                  {scanSuccessHint}
                </p>
              ) : null}
            </div>
          ) : null}

          {stepKey === "socials" ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Optional</p>
                <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug mt-1">
                  Any social profiles?
                </h2>
                <p className="text-charcoal/55 text-base pt-2">
                  Add up to three full URLs. When you press <span className="font-medium text-charcoal/70">Continue</span>
                  , we fetch your main website plus these links (where allowed) and merge the text into one brand
                  snapshot—then pre-fill empty fields on the next screens.
                </p>
              </div>
              <div className="space-y-5">
                {state.socials.map((s, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-charcoal/10 bg-charcoal/[0.02] p-4 space-y-3 transition-colors duration-200 hover:border-brass/25"
                  >
                    <p className="text-xs font-bold text-charcoal/40 uppercase tracking-wider">Link {i + 1}</p>
                    <input
                      value={s.label}
                      onChange={(e) => updateSocial(i, "label", e.target.value)}
                      className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm focus:border-brass focus:outline-none focus:ring-2 focus:ring-brass/20"
                      placeholder="Label (e.g. Instagram)"
                    />
                    <input
                      value={s.url}
                      onChange={(e) => updateSocial(i, "url", e.target.value)}
                      className="w-full rounded-xl border border-charcoal/15 bg-white px-4 py-3 text-sm focus:border-brass focus:outline-none focus:ring-2 focus:ring-brass/20"
                      placeholder="https://…"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {stepKey === "story" ? (
            <div className="space-y-6">
              {postSocialsBanner ? (
                <div
                  className={
                    postSocialsBanner.variant === "success"
                      ? "rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
                      : "rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
                  }
                >
                  {postSocialsBanner.text}
                </div>
              ) : null}
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Optional · helps AI</p>
                <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug mt-1">
                  Tell us about the brand
                </h2>
              </div>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Short summary</span>
                <textarea
                  value={state.brand_summary}
                  onChange={(e) => setState((p) => ({ ...p, brand_summary: e.target.value }))}
                  className={`${inputClass} min-h-[120px] resize-y text-base leading-relaxed`}
                  placeholder="What you do, who you serve, what makes you different…"
                />
                <span className="mt-2 block text-xs text-charcoal/45">
                  Optional · if you write something, use at least 20 characters so we can use it reliably.
                </span>
              </label>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Voice in a phrase</span>
                <input
                  value={state.voice_name}
                  onChange={(e) => setState((p) => ({ ...p, voice_name: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. Warm, direct, no jargon"
                />
              </label>
            </div>
          ) : null}

          {stepKey === "positioning" ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Optional</p>
                <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug mt-1">
                  Positioning snapshot
                </h2>
                <p className="text-charcoal/55 text-base pt-2">Three short lines—only if you know them by heart.</p>
              </div>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Who you help</span>
                <input
                  value={state.who_we_help}
                  onChange={(e) => setState((p) => ({ ...p, who_we_help: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. Busy founders"
                />
              </label>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">What you do</span>
                <input
                  value={state.what_we_do}
                  onChange={(e) => setState((p) => ({ ...p, what_we_do: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. Simplify their workflow"
                />
              </label>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Why you</span>
                <input
                  value={state.why_us}
                  onChange={(e) => setState((p) => ({ ...p, why_us: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. Trusted by hundreds of teams"
                />
              </label>
            </div>
          ) : null}

          {stepKey === "tone" ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Optional</p>
                <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug mt-1">
                  Tone & guardrails
                </h2>
                <p className="text-charcoal/55 text-base pt-2">Comma or line separated lists work great.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-base font-medium text-charcoal/80">Adjectives</span>
                  <textarea
                    value={state.tone_adjectives}
                    onChange={(e) => setState((p) => ({ ...p, tone_adjectives: e.target.value }))}
                    className={`${inputClass} min-h-[88px] text-base`}
                    placeholder="Measured, confident, plain-speaking"
                  />
                </label>
                <label className="block">
                  <span className="text-base font-medium text-charcoal/80">Do</span>
                  <textarea
                    value={state.tone_dos}
                    onChange={(e) => setState((p) => ({ ...p, tone_dos: e.target.value }))}
                    className={`${inputClass} min-h-[88px] text-base`}
                    placeholder="Short sentences; be specific"
                  />
                </label>
                <label className="block">
                  <span className="text-base font-medium text-charcoal/80">Don&apos;t</span>
                  <textarea
                    value={state.tone_donts}
                    onChange={(e) => setState((p) => ({ ...p, tone_donts: e.target.value }))}
                    className={`${inputClass} min-h-[88px] text-base`}
                    placeholder="No jargon walls"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-base font-medium text-charcoal/80">Banned phrases</span>
                  <textarea
                    value={state.tone_banned_phrases}
                    onChange={(e) => setState((p) => ({ ...p, tone_banned_phrases: e.target.value }))}
                    className={`${inputClass} min-h-[88px] text-base`}
                    placeholder="Words or phrases to avoid"
                  />
                </label>
              </div>
            </div>
          ) : null}

          {stepKey === "audience" ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Optional</p>
                <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug mt-1">
                  Audience & boundaries
                </h2>
              </div>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Primary audience</span>
                <textarea
                  value={state.audience_primary}
                  onChange={(e) => setState((p) => ({ ...p, audience_primary: e.target.value }))}
                  className={`${inputClass} min-h-[88px] text-base`}
                  placeholder="Comma or new lines"
                />
              </label>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Secondary audience</span>
                <textarea
                  value={state.audience_secondary}
                  onChange={(e) => setState((p) => ({ ...p, audience_secondary: e.target.value }))}
                  className={`${inputClass} min-h-[72px] text-base`}
                />
              </label>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Differentiators</span>
                <textarea
                  value={state.differentiators}
                  onChange={(e) => setState((p) => ({ ...p, differentiators: e.target.value }))}
                  className={`${inputClass} min-h-[88px] text-base`}
                />
              </label>
              <label className="block">
                <span className="text-base font-medium text-charcoal/80">Taboo topics</span>
                <textarea
                  value={state.taboo_topics}
                  onChange={(e) => setState((p) => ({ ...p, taboo_topics: e.target.value }))}
                  className={`${inputClass} min-h-[72px] text-base`}
                />
              </label>
            </div>
          ) : null}

          {stepKey === "documents" ? (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Almost done</p>
                <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug mt-1">
                  Upload any brand docs?
                </h2>
                <p className="text-charcoal/55 text-base pt-2">
                  PDFs or text files—optional. We extract text for your Brand Brain.
                </p>
              </div>
              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-charcoal/15 bg-charcoal/[0.02] px-6 py-12 transition-colors duration-200 hover:border-brass/40 hover:bg-brass/5 cursor-pointer">
                <input
                  type="file"
                  multiple
                  className="sr-only"
                  accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/*"
                  onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                />
                <span className="text-lg font-medium text-charcoal">Drop files or click to browse</span>
                <span className="text-sm text-charcoal/50 mt-2">
                  {files.length ? `${files.length} file(s) selected` : "No files selected"}
                </span>
              </label>
              <div className="rounded-2xl bg-charcoal/[0.03] border border-charcoal/10 p-5 space-y-2">
                <p className="text-sm font-semibold text-charcoal">Ready to create</p>
                <p className="text-sm text-charcoal/60">
                  <span className="font-medium text-charcoal">{state.name.trim() || "Your brand"}</span>
                  {state.industry.trim() ? ` · ${state.industry.trim()}` : ""}
                </p>
                <p className="text-xs text-charcoal/45 break-all">{normalizeWebsiteUrl(state.website)}</p>
              </div>
              {clientError ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                  {clientError}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Nav (not on intro — intro has its own CTA) */}
          {stepKey !== "intro" ? (
            <div className="mt-12 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={goBack}
                disabled={step <= 1 || navBusy}
                className="rounded-full px-6 py-3 text-sm font-semibold text-charcoal/55 transition-colors hover:text-charcoal disabled:opacity-30 disabled:pointer-events-none"
              >
                Back
              </button>
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                {stepKey !== "documents" ? (
                  <button
                    type="button"
                    onClick={() => void handleContinue()}
                    disabled={continueDisabled}
                    className="rounded-full bg-charcoal px-8 py-4 text-base font-semibold text-[#faf8f5] shadow-md transition-all duration-200 hover:bg-charcoal/90 disabled:opacity-35 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98] inline-flex items-center justify-center gap-2 min-w-[10rem]"
                  >
                    {navBusy && stepKey === "socials" ? (
                      <>
                        <span className="h-4 w-4 border-2 border-[#faf8f5]/35 border-t-[#faf8f5] rounded-full animate-spin" />
                        Gathering…
                      </>
                    ) : (
                      "Continue"
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isPending || !isValidHttpUrl(state.website) || state.name.trim().length < 2}
                    onClick={onSubmit}
                    className="rounded-full bg-brass px-8 py-4 text-base font-semibold text-charcoal shadow-md transition-all duration-200 hover:bg-brass/90 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    {isPending ? (
                      <>
                        <span className="h-4 w-4 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin" />
                        Creating…
                      </>
                    ) : (
                      "Create brand"
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : null}

          {stepKey !== "intro" ? (
            <p className="mt-6 text-center text-xs text-charcoal/40">
              {stepLabel(stepKey)} · Press Continue or use the buttons
            </p>
          ) : null}
    </WizardShell>
  );
}
