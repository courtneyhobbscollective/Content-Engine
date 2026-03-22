"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { generateIdeasAction } from "@/app/app/brands/[brandId]/actions";
import { FlowStageChips } from "@/components/wizard/FlowStageChips";
import {
  MilestoneCelebrateSequence,
  WizardCelebrateMark,
} from "@/components/wizard/MilestoneCelebrateSequence";
import { WizardShell } from "@/components/wizard/WizardShell";
import { IdeasScheduleCalendarPanel } from "@/components/ideas/IdeasScheduleCalendar";
import { IdeasView } from "@/modules/content-engine/ui/IdeasView";
import type { ContentIdeaV1 } from "@/modules/content-engine/schemas/content-idea";

type PreKey = "intro" | "context" | "planning" | "formats" | "generate";
type ReviewKey = "intro" | "ideas" | "schedule" | "complete";

function IdeasPendingNotice() {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 space-y-2">
      <div className="flex items-center gap-3">
        <span className="h-5 w-5 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin shrink-0" />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-charcoal">Generating ideas…</p>
          <p className="text-xs text-charcoal/65">
            Brand Brain + Strategy + pillars. Often 30–90 seconds—don&apos;t refresh.
          </p>
        </div>
      </div>
      <div className="h-2 w-full rounded bg-charcoal/10 overflow-hidden">
        <div className="h-full w-2/3 bg-brass/70 animate-pulse rounded" />
      </div>
    </div>
  );
}

function IdeasGenerateButton() {
  const { pending } = useFormStatus();
  return (
    <>
      <button
        type="submit"
        disabled={pending}
        className="mt-4 w-full rounded-full bg-brass px-8 py-4 text-base font-semibold text-charcoal shadow-md transition-all duration-200 hover:bg-brass/90 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100"
      >
        {pending ? (
          <span className="inline-flex items-center justify-center gap-2">
            <span className="h-4 w-4 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin" />
            Generating…
          </span>
        ) : (
          "Generate Ideas"
        )}
      </button>
      <p className="mt-2 text-xs text-charcoal/50 text-center">
        {pending ? "Hang tight…" : "Uses your active Brand Brain, Strategy, and pillars."}
      </p>
    </>
  );
}

const hint = "text-sm text-charcoal/55 leading-snug";
const inputClass =
  "mt-1 w-full rounded-2xl border-2 border-charcoal/10 bg-white px-4 py-3 text-base text-charcoal shadow-sm focus:border-brass focus:outline-none focus:ring-4 focus:ring-brass/15";

export function IdeasWizard(props: {
  brandId: string;
  brandName: string;
  planningPeriodLabel: string;
  hasValidStrategy: boolean;
  initialIdeas: ContentIdeaV1[];
  actionError?: string;
  entryCelebrate?: boolean;
}) {
  const {
    brandId,
    brandName,
    planningPeriodLabel,
    hasValidStrategy,
    initialIdeas,
    actionError,
    entryCelebrate = false,
  } = props;
  const router = useRouter();

  const mode = !hasValidStrategy ? "locked" : initialIdeas.length > 0 ? "review" : "pre";
  const reviewSteps: ReviewKey[] = ["intro", "ideas", "schedule", "complete"];
  const preSteps: PreKey[] = ["intro", "context", "planning", "formats", "generate"];

  const steps = mode === "review" ? reviewSteps : mode === "pre" ? preSteps : (["locked"] as const);
  const [step, setStep] = useState(0);

  const [entryGate, setEntryGate] = useState<"celebrate" | "go">(() =>
    entryCelebrate && initialIdeas.length > 0 ? "celebrate" : "go",
  );

  /**
   * After generate, the server redirects to the same route with new search params. Next.js may reuse
   * this client component without remounting, leaving `step` at the last pre-flow index (e.g. 4) while
   * `steps` switches to the shorter review flow — `steps[4]` is undefined (blank screen) and progress
   * can exceed 100% (e.g. 200%). Reset when the step list length or mode changes.
   */
  useEffect(() => {
    setStep((s) => {
      const max = Math.max(0, steps.length - 1);
      if (s > max) return 0;
      return s;
    });
  }, [mode, steps.length]);

  useEffect(() => {
    if (entryGate !== "celebrate") return;
    const t = window.setTimeout(() => {
      setEntryGate("go");
      setStep(1);
      const q = new URLSearchParams();
      q.set("period", planningPeriodLabel);
      router.replace(`/app/brands/${brandId}/ideas?${q.toString()}`, { scroll: false });
    }, 1400);
    return () => window.clearTimeout(t);
  }, [entryGate, brandId, router, planningPeriodLabel]);

  const maxStepIndex = Math.max(0, steps.length - 1);
  /** If `step` is stale/out of range, show intro (index 0), not the last review step. */
  const safeStep =
    step > maxStepIndex ? 0 : Math.min(Math.max(0, step), maxStepIndex);
  const stepKey = steps[safeStep];
  const totalForProgress = Math.max(steps.length - 1, 1);
  const progress = Math.min(
    100,
    safeStep <= 0 ? 0 : Math.round((safeStep / totalForProgress) * 100),
  );

  const goNext = useCallback(() => {
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }, [steps.length]);

  const goBack = useCallback(() => {
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const milestoneStages = useMemo(
    () => [
      { label: "Brand setup", done: true },
      { label: "Brand Brain", done: true },
      { label: "Strategy", done: true },
      { label: "Ideas", done: mode === "review" },
    ],
    [mode],
  );

  const reviewContentTotal = Math.max(reviewSteps.length - 2, 1);

  const topBanner = actionError ? (
    <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
      <strong className="font-semibold">Something went wrong</strong>
      <p className="mt-1 break-words">{actionError}</p>
    </div>
  ) : null;

  if (mode === "locked") {
    return (
      <WizardShell
        animateKey="ideas-locked"
        progress={null}
        exitHref="/app/dashboard"
        exitLabel="← Dashboard"
        topBanner={topBanner}
      >
        <div className="space-y-8 text-center">
          <FlowStageChips stages={milestoneStages} />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Content ideas</p>
          <h1 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Strategy required</h1>
          <p className={hint + " max-w-md mx-auto"}>
            Generate strategy first—we&apos;ll then propose on-brand ideas tied to your pillars and this planning
            period.
          </p>
          <Link
            href={`/app/brands/${brandId}/strategy`}
            className="inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90"
          >
            Go to Strategy
          </Link>
        </div>
      </WizardShell>
    );
  }

  if (mode === "pre") {
    const sk = stepKey as PreKey;
    return (
      <WizardShell
        animateKey={`ideas-pre-${sk}-${safeStep}`}
        progress={sk === "intro" ? null : progress}
        progressHint={sk === "intro" ? undefined : `${progress}%`}
        exitHref="/app/dashboard"
        exitLabel="← Dashboard"
        topBanner={topBanner}
      >
        {/* One form for planning → formats → generate so fields stay in the DOM and submit together */}
        <form action={generateIdeasAction} className="space-y-6">
          <input type="hidden" name="brandId" value={brandId} />
          <input type="hidden" name="planningPeriodType" value="month" />

          {sk === "intro" ? (
            <div className="space-y-8 text-center">
              <FlowStageChips stages={milestoneStages} />
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Step 4 · Content ideas</p>
              <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
                Plan the <span className="text-charcoal/70">month&apos;s content mix.</span>
              </h1>
              <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
                Set volume and optional format targets. Ideas align to your strategy pillars and tone—then you can review
                everything in clear groups by asset type.
              </p>
              <button
                type="button"
                onClick={goNext}
                className="mt-2 inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90 active:scale-[0.98]"
              >
                Continue
              </button>
            </div>
          ) : null}

          {sk === "context" ? (
            <div className="space-y-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
                Step {safeStep + 1} of {preSteps.length}
              </p>
              <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">What you&apos;ll get</h2>
              <p className={hint}>
                Each idea includes pillar, format, hook, rationale, draft caption, and hashtags for{" "}
                <span className="font-medium text-charcoal/70">{brandName}</span>—using your saved Brand Brain and
                Strategy.
              </p>
            </div>
          ) : null}

          <div className={sk === "planning" ? "space-y-6" : "hidden"} aria-hidden={sk !== "planning"}>
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
              Step {preSteps.indexOf("planning") + 1} of {preSteps.length}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Planning period &amp; volume</h2>
            <p className={hint}>Default month is suggested—you can change the label (e.g. &quot;Q2 campaign&quot;).</p>
            <div className="space-y-4">
              <label className="block">
                <span className="text-sm font-medium text-charcoal/70">Month / period label</span>
                <input
                  name="planningPeriodLabel"
                  defaultValue={planningPeriodLabel}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-charcoal/70">Total ideas (4–80)</span>
                <input
                  name="totalIdeas"
                  type="number"
                  min={4}
                  max={80}
                  defaultValue={12}
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <div className={sk === "formats" ? "space-y-6" : "hidden"} aria-hidden={sk !== "formats"}>
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
              Step {preSteps.indexOf("formats") + 1} of {preSteps.length}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Format mix</h2>
            <p className={hint}>Optional targets per type. Use 0 everywhere to let the model choose.</p>
            <fieldset className="rounded-2xl border-2 border-charcoal/10 p-4 space-y-3">
              <legend className="text-xs font-semibold text-charcoal/80 px-1">Format quotas</legend>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <label className="flex flex-col gap-1">
                  <span className="text-charcoal/65">Graphic</span>
                  <input
                    name="fmt_graphic"
                    type="number"
                    min={0}
                    max={60}
                    defaultValue={0}
                    className="rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-charcoal/65">Carousel</span>
                  <input
                    name="fmt_carousel"
                    type="number"
                    min={0}
                    max={60}
                    defaultValue={0}
                    className="rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-charcoal/65">Short video</span>
                  <input
                    name="fmt_short_video"
                    type="number"
                    min={0}
                    max={60}
                    defaultValue={0}
                    className="rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-charcoal/65">Longform</span>
                  <input
                    name="fmt_longform"
                    type="number"
                    min={0}
                    max={60}
                    defaultValue={0}
                    className="rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </label>
                <label className="flex flex-col gap-1 col-span-2">
                  <span className="text-charcoal/65">Image</span>
                  <input
                    name="fmt_image"
                    type="number"
                    min={0}
                    max={60}
                    defaultValue={0}
                    className="rounded-xl border border-charcoal/15 px-3 py-2 max-w-[50%]"
                  />
                </label>
              </div>
            </fieldset>
          </div>

          <div className={sk === "generate" ? "space-y-6" : "hidden"} aria-hidden={sk !== "generate"}>
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
              Step {preSteps.indexOf("generate") + 1} of {preSteps.length}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Generate</h2>
            <p className={hint}>Go back if you need to tweak period, volume, or formats.</p>
            <div className="space-y-3">
              <IdeasPendingNotice />
              <IdeasGenerateButton />
            </div>
          </div>

          {sk !== "intro" && sk !== "generate" ? (
            <div className="mt-12 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={goBack}
                className="rounded-full px-6 py-3 text-sm font-semibold text-charcoal/55 transition-colors hover:text-charcoal"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goNext}
                className="rounded-full bg-charcoal px-8 py-4 text-base font-semibold text-[#faf8f5] shadow-md transition-all duration-200 hover:bg-charcoal/90 hover:scale-[1.02] active:scale-[0.98]"
              >
                Continue
              </button>
            </div>
          ) : null}

          {sk === "generate" ? (
            <div className="mt-12">
              <button
                type="button"
                onClick={goBack}
                className="rounded-full px-6 py-3 text-sm font-semibold text-charcoal/55 transition-colors hover:text-charcoal"
              >
                Back
              </button>
            </div>
          ) : null}
        </form>
      </WizardShell>
    );
  }

  const rk = stepKey as ReviewKey;

  if (entryGate === "celebrate") {
    return (
      <WizardShell
        animateKey="ideas-entry-celebrate"
        progress={null}
        exitHref="/app/dashboard"
        exitLabel="← Dashboard"
        topBanner={topBanner}
      >
        <div className="py-4">
          <WizardCelebrateMark
            kicker="All set"
            headline={
              <>
                <span className="text-charcoal/80">Ideas ready</span>
                <br />
                <span className="text-charcoal">{brandName}</span>
              </>
            }
            subtitle={`${initialIdeas.length} ideas for ${planningPeriodLabel}. Next, browse by asset type.`}
          />
        </div>
      </WizardShell>
    );
  }

  return (
    <WizardShell
      animateKey={`ideas-rev-${rk}-${safeStep}`}
      progress={rk === "intro" ? null : progress}
      progressHint={rk === "intro" ? undefined : `${progress}%`}
      exitHref="/app/dashboard"
      exitLabel="← Dashboard"
      topBanner={topBanner}
      maxWidthClass={rk === "ideas" || rk === "schedule" ? "max-w-[min(100%,80rem)]" : "max-w-2xl"}
    >
      {rk === "intro" ? (
        <div className="space-y-8 text-center">
          <FlowStageChips stages={milestoneStages} />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Ideas loaded</p>
          <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
            {initialIdeas.length} ideas · {planningPeriodLabel}
          </h1>
          <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
            Review the full set in the next step—grouped by asset type with captions and hooks.
          </p>
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90 active:scale-[0.98]"
          >
            View idea set
          </button>
        </div>
      ) : null}

      {rk === "ideas" ? (
        <div className="space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
              Section {safeStep} of {reviewContentTotal}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Your ideas</h2>
            <p className="text-sm text-charcoal/50 leading-relaxed max-w-2xl">
              Simple grid by asset type—expand a card when you need the full brief.
            </p>
          </div>
          <IdeasView ideas={initialIdeas} />
        </div>
      ) : null}

      {rk === "schedule" ? (
        <div className="space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
              Section {safeStep} of {reviewContentTotal}
            </p>
          </div>
          <IdeasScheduleCalendarPanel
            ideas={initialIdeas}
            planningPeriodLabel={planningPeriodLabel}
            planningPeriodType={initialIdeas[0]?.planning_period_type ?? "month"}
          />
        </div>
      ) : null}

      {rk === "complete" ? (
        <MilestoneCelebrateSequence
          kicker="Flow complete"
          headline={
            <>
              <span className="text-charcoal/80">You&apos;re set</span>{" "}
              <span className="text-charcoal">for {planningPeriodLabel}</span>
            </>
          }
          subtitle="Regenerate ideas anytime from this tab with a new period or volume."
        >
          <div className="space-y-6 text-center">
            <Link
              href="/app/dashboard"
              className="inline-flex items-center justify-center rounded-full bg-charcoal px-8 py-4 text-base font-semibold text-[#faf8f5] shadow-md transition-all duration-200 hover:bg-charcoal/90 hover:scale-[1.02] active:scale-[0.98]"
            >
              Back to dashboard
            </Link>
          </div>
        </MilestoneCelebrateSequence>
      ) : null}

      {rk !== "intro" ? (
        <div className="mt-12 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={goBack}
            disabled={safeStep <= 0}
            className="rounded-full px-6 py-3 text-sm font-semibold text-charcoal/55 transition-colors hover:text-charcoal disabled:opacity-30 disabled:pointer-events-none"
          >
            Back
          </button>
          {rk === "ideas" ? (
            <div className="flex justify-end w-full sm:w-auto">
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-charcoal/15 bg-white px-5 py-2.5 text-sm font-semibold text-charcoal shadow-sm transition-colors hover:bg-[#faf8f5] hover:border-charcoal/25 sm:px-8 sm:py-4 sm:text-base"
              >
                <svg className="h-4 w-4 text-charcoal/50 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                  <path
                    fillRule="evenodd"
                    d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h8.5a.75.75 0 00.75-.75v-8.5a.75.75 0 00-.22-.53l-4-4a.75.75 0 00-.53-.22h-4zm-1.5 13.25V3.75A1.5 1.5 0 014.25 2h4.879a1.5 1.5 0 011.06.44l4.122 4.12a1.5 1.5 0 01.439 1.061V16.25A1.5 1.5 0 0115.75 18h-9.5a1.5 1.5 0 01-1.5-1.5zM6.75 6.5a.75.75 0 000 1.5h2.5a.75.75 0 000-1.5h-2.5zm0 3.5a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5zm0 3.5a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5z"
                    clipRule="evenodd"
                  />
                </svg>
                Send ideas to posting calendar
              </button>
            </div>
          ) : null}
          {rk === "schedule" ? (
            <button
              type="button"
              onClick={goNext}
              className="rounded-full bg-charcoal px-8 py-4 text-base font-semibold text-[#faf8f5] shadow-md transition-all duration-200 hover:bg-charcoal/90 hover:scale-[1.02] active:scale-[0.98]"
            >
              Finish review
            </button>
          ) : null}
        </div>
      ) : null}

      {rk !== "intro" ? (
        <p className="mt-6 text-center text-xs text-charcoal/40">
          Content ideas ·{" "}
          {rk === "complete" ? "Done" : rk === "schedule" ? "Posting calendar" : "Review"}
        </p>
      ) : null}
    </WizardShell>
  );
}
