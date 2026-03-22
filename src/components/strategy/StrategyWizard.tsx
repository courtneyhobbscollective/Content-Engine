"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { generateStrategyAction } from "@/app/app/brands/[brandId]/actions";
import { FlowStageChips } from "@/components/wizard/FlowStageChips";
import {
  MilestoneCelebrateSequence,
  WizardCelebrateMark,
} from "@/components/wizard/MilestoneCelebrateSequence";
import { WizardShell } from "@/components/wizard/WizardShell";
import type { BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";
import type { StrategyV1 } from "@/modules/content-engine/schemas/strategy";

type PreKey = "intro" | "context" | "generate";
type ReviewKey =
  | "intro"
  | "positioning"
  | "goals"
  | "audiences"
  | "objectives"
  | "platforms"
  | "pillars"
  | "messaging"
  | "formats"
  | "notes"
  | "complete";

function StrategySubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-6 inline-flex w-full sm:w-auto items-center justify-center rounded-full bg-brass px-10 py-4 text-base font-semibold text-charcoal shadow-lg transition-all duration-200 hover:bg-brass/90 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100"
    >
      {pending ? (
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin" />
          Generating strategy…
        </span>
      ) : (
        "Generate Strategy"
      )}
    </button>
  );
}

function RegenerateStrategyButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="text-sm font-semibold text-charcoal/55 hover:text-charcoal underline-offset-2 hover:underline disabled:opacity-50"
    >
      {pending ? "Regenerating…" : "Regenerate from current Brand Brain"}
    </button>
  );
}

function StepCard(props: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-charcoal/10 bg-charcoal/[0.02] px-5 py-4 space-y-3 text-base text-charcoal/85 leading-relaxed">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-charcoal/45">{props.title}</h3>
      {props.children}
    </div>
  );
}

const hint = "text-sm text-charcoal/55 leading-snug";

export function StrategyWizard(props: {
  brandId: string;
  brandName: string;
  initialBrain: BrandBrainV1 | null;
  initialStrategy: StrategyV1 | null;
  actionError?: string;
  schemaWarning?: string;
  entryCelebrate?: boolean;
}) {
  const {
    brandId,
    brandName,
    initialBrain,
    initialStrategy,
    actionError,
    schemaWarning,
    entryCelebrate = false,
  } = props;
  const router = useRouter();

  const reviewSteps: ReviewKey[] = useMemo(() => {
    const s: ReviewKey[] = [
      "intro",
      "positioning",
      "goals",
      "audiences",
      "objectives",
      "platforms",
      "pillars",
      "messaging",
      "formats",
    ];
    if (initialStrategy && initialStrategy.notes_or_watchouts.length > 0) s.push("notes");
    s.push("complete");
    return s;
  }, [initialStrategy]);

  const reviewContentTotal = Math.max(reviewSteps.length - 2, 1);
  const preSteps: PreKey[] = ["intro", "context", "generate"];

  const mode = initialStrategy ? "review" : initialBrain ? "pre" : "locked";
  const steps =
    mode === "review" ? reviewSteps : mode === "pre" ? preSteps : (["locked"] as const);
  const [step, setStep] = useState(0);

  const [entryGate, setEntryGate] = useState<"celebrate" | "go">(() =>
    entryCelebrate && initialStrategy ? "celebrate" : "go",
  );

  useEffect(() => {
    if (entryGate !== "celebrate") return;
    const t = window.setTimeout(() => {
      setEntryGate("go");
      router.replace(`/app/brands/${brandId}/strategy`, { scroll: false });
    }, 1400);
    return () => window.clearTimeout(t);
  }, [entryGate, brandId, router]);

  /** Same-route navigation after generate can preserve a stale `step` from the pre flow. */
  useEffect(() => {
    setStep((s) => {
      const max = Math.max(0, steps.length - 1);
      if (s > max) return 0;
      return s;
    });
  }, [mode, steps.length]);

  const maxStepIndex = Math.max(0, steps.length - 1);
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
      { label: "Strategy", done: mode === "review" },
      { label: "Ideas", done: false },
    ],
    [mode],
  );

  const topBanner = (
    <>
      {actionError ? (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <strong className="font-semibold">Something went wrong</strong>
          <p className="mt-1 break-words">{actionError}</p>
        </div>
      ) : null}
      {schemaWarning ? (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {schemaWarning}
        </div>
      ) : null}
    </>
  );

  if (mode === "locked") {
    return (
      <WizardShell
        animateKey="strategy-locked"
        progress={null}
        exitHref="/app/dashboard"
        exitLabel="← Dashboard"
        topBanner={topBanner}
      >
        <div className="space-y-8 text-center">
          <FlowStageChips stages={milestoneStages} />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Strategy</p>
          <h1 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">
            Brand Brain required first
          </h1>
          <p className={hint + " max-w-md mx-auto"}>
            Generate and review your Brand Brain, then come back here—we&apos;ll build pillars, channels, and cadence
            from it.
          </p>
          <Link
            href={`/app/brands/${brandId}/brain`}
            className="inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90"
          >
            Go to Brand Brain
          </Link>
        </div>
      </WizardShell>
    );
  }

  if (mode === "pre") {
    const sk = stepKey as PreKey;
    return (
      <WizardShell
        animateKey={`str-pre-${sk}-${safeStep}`}
        progress={sk === "intro" ? null : progress}
        progressHint={sk === "intro" ? undefined : `${progress}%`}
        exitHref="/app/dashboard"
        exitLabel="← Dashboard"
        topBanner={topBanner}
      >
        {sk === "intro" ? (
          <div className="space-y-8 text-center">
            <FlowStageChips stages={milestoneStages} />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Step 3 · Strategy</p>
            <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
              From Brand Brain to <span className="text-charcoal/70">content strategy.</span>
            </h1>
            <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
              We&apos;ll shape goals, audiences, pillars, platform mix, and posting rhythm—grounded in your active Brand
              Brain.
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
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">What powers this</h2>
            <p className={hint}>
              Strategy generation reads your <span className="font-medium text-charcoal/70">active Brand Brain</span> for{" "}
              {brandName}—positioning, tone, audience, and differentiators. It does not create content ideas yet.
            </p>
          </div>
        ) : null}

        {sk === "generate" ? (
          <div className="space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
              Step {safeStep + 1} of {preSteps.length}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Generate Strategy</h2>
            <p className={hint}>Usually 30–90 seconds with a live API key.</p>
            <form action={generateStrategyAction}>
              <input type="hidden" name="brandId" value={brandId} />
              <StrategySubmitButton />
            </form>
          </div>
        ) : null}

        {sk !== "intro" ? (
          <div className="mt-12 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={goBack}
              className="rounded-full px-6 py-3 text-sm font-semibold text-charcoal/55 transition-colors hover:text-charcoal"
            >
              Back
            </button>
            {sk === "context" ? (
              <button
                type="button"
                onClick={goNext}
                className="rounded-full bg-charcoal px-8 py-4 text-base font-semibold text-[#faf8f5] shadow-md transition-all duration-200 hover:bg-charcoal/90 hover:scale-[1.02] active:scale-[0.98]"
              >
                Continue
              </button>
            ) : null}
          </div>
        ) : null}
      </WizardShell>
    );
  }

  const s = initialStrategy!;
  const rk = stepKey as ReviewKey;

  if (entryGate === "celebrate") {
    return (
      <WizardShell
        animateKey="strategy-entry-celebrate"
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
                <span className="text-charcoal/80">Strategy saved</span>
                <br />
                <span className="text-charcoal">{brandName}</span>
              </>
            }
            subtitle="Review the plan section by section—then generate content ideas."
          />
        </div>
      </WizardShell>
    );
  }

  return (
    <WizardShell
      animateKey={`str-rev-${rk}-${safeStep}`}
      progress={rk === "intro" ? null : progress}
      progressHint={rk === "intro" ? undefined : `${progress}%`}
      exitHref="/app/dashboard"
      exitLabel="← Dashboard"
      topBanner={topBanner}
    >
      {rk === "intro" ? (
        <div className="space-y-8 text-center">
          <FlowStageChips stages={milestoneStages} />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Strategy ready</p>
          <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
            Your plan for <span className="text-charcoal">{brandName}</span>
          </h1>
          <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
            Walk through goals, pillars, channels, and rhythm. When you&apos;re ready, move on to content ideas.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90 active:scale-[0.98]"
            >
              Review sections
            </button>
            <form action={generateStrategyAction} className="inline-flex">
              <input type="hidden" name="brandId" value={brandId} />
              <RegenerateStrategyButton />
            </form>
          </div>
        </div>
      ) : null}

      {rk === "positioning" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Positioning summary</h2>
          <StepCard title="Overview">
            <p className="whitespace-pre-wrap">{s.brand_positioning_summary}</p>
          </StepCard>
        </div>
      ) : null}

      {rk === "goals" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Goals</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <StepCard title="Business goals">
              <ul className="list-disc pl-5 space-y-1">
                {s.business_goals.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </StepCard>
            <StepCard title="Marketing goals">
              <ul className="list-disc pl-5 space-y-1">
                {s.marketing_goals.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </StepCard>
          </div>
        </div>
      ) : null}

      {rk === "audiences" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Target audiences</h2>
          <div className="space-y-3">
            {s.target_audiences.map((a) => (
              <StepCard key={a.segment} title={a.segment}>
                {a.role ? <p className="text-sm text-charcoal/70">Role: {a.role}</p> : null}
                {a.context ? <p className="text-sm text-charcoal/70">Context: {a.context}</p> : null}
              </StepCard>
            ))}
          </div>
        </div>
      ) : null}

      {rk === "objectives" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Content objectives</h2>
          <div className="space-y-3">
            {s.content_objectives.map((o) => (
              <StepCard key={o.objective} title={o.objective}>
                {o.success_metric ? (
                  <p className="text-sm text-charcoal/70">Success metric: {o.success_metric}</p>
                ) : null}
              </StepCard>
            ))}
          </div>
        </div>
      ) : null}

      {rk === "platforms" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Platforms &amp; rhythm</h2>
          <StepCard title="Platform priorities">
            <div className="space-y-2">
              {s.platform_priorities.map((p) => (
                <div key={`${p.platform}-${p.priority}`} className="rounded-xl border border-charcoal/10 p-3">
                  <p className="font-medium text-charcoal">
                    {p.platform} (priority {p.priority})
                  </p>
                  {p.rationale ? <p className="text-sm text-charcoal/70 mt-1">{p.rationale}</p> : null}
                </div>
              ))}
            </div>
          </StepCard>
          <StepCard title="Posting rhythm">
            <p>
              Cadence: <span className="font-medium text-charcoal">{s.posting_rhythm.cadence_per_week}</span> posts /
              week
            </p>
            {s.posting_rhythm.distribution_notes ? (
              <p className="text-sm text-charcoal/70 mt-2">{s.posting_rhythm.distribution_notes}</p>
            ) : null}
            {s.posting_rhythm.rhythm_by_funnel?.length ? (
              <ul className="list-disc pl-5 text-sm mt-2 space-y-1">
                {s.posting_rhythm.rhythm_by_funnel.map((r) => (
                  <li key={r.funnel_stage}>
                    {r.funnel_stage}: {r.posts_per_week}
                  </li>
                ))}
              </ul>
            ) : null}
          </StepCard>
        </div>
      ) : null}

      {rk === "pillars" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Content pillars</h2>
          <div className="space-y-3">
            {s.content_pillars.map((p) => (
              <StepCard key={`${p.platform}-${p.title}`} title={p.title}>
                <p className="text-sm text-charcoal/75">{p.description}</p>
                <p className="text-xs text-charcoal/50 mt-2">
                  Platform: {p.platform} · Funnel: {p.funnel_stage}
                </p>
              </StepCard>
            ))}
          </div>
        </div>
      ) : null}

      {rk === "messaging" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Messaging &amp; tone</h2>
          <div className="space-y-3">
            {s.messaging_angles.map((m) => (
              <StepCard key={m.angle} title={m.angle}>
                <p className="text-sm text-charcoal/75">{m.narrative}</p>
                {m.proof_points?.length ? (
                  <ul className="list-disc pl-5 text-sm mt-2 space-y-1">
                    {m.proof_points.map((pp) => (
                      <li key={pp}>{pp}</li>
                    ))}
                  </ul>
                ) : null}
              </StepCard>
            ))}
          </div>
          <StepCard title="Tone guidelines">
            <p className="text-sm">Adjectives: {s.tone_guidelines.adjectives.join(", ")}</p>
            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              <div>
                <p className="font-medium text-sm">Dos</p>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {s.tone_guidelines.dos.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-sm">Don&apos;ts</p>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {s.tone_guidelines.donts.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </StepCard>
        </div>
      ) : null}

      {rk === "formats" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Formats &amp; CTAs</h2>
          <StepCard title="Recommended formats">
            <div className="space-y-2">
              {s.recommended_formats.map((f) => (
                <div key={`${f.platform}-${f.format}`} className="rounded-xl border border-charcoal/10 p-3">
                  <p className="font-medium text-charcoal">
                    {f.platform} · {f.format}
                  </p>
                  {f.when_to_use ? <p className="text-sm text-charcoal/70">{f.when_to_use}</p> : null}
                </div>
              ))}
            </div>
          </StepCard>
          <StepCard title="Calls to action">
            <ul className="list-disc pl-5 space-y-1">
              {s.calls_to_action.map((c) => (
                <li key={c.cta}>
                  {c.cta}
                  {c.funnel_stage ? ` · ${c.funnel_stage}` : ""}
                  {c.platform ? ` · ${c.platform}` : ""}
                </li>
              ))}
            </ul>
          </StepCard>
        </div>
      ) : null}

      {rk === "notes" && s.notes_or_watchouts.length ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {safeStep} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Notes &amp; watchouts</h2>
          <StepCard title="Keep in mind">
            <ul className="list-disc pl-5 space-y-1">
              {s.notes_or_watchouts.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </StepCard>
        </div>
      ) : null}

      {rk === "complete" ? (
        <MilestoneCelebrateSequence
          kicker="Milestone complete"
          headline={
            <>
              <span className="text-charcoal/80">Strategy</span>{" "}
              <span className="text-charcoal">ready for ideas</span>
            </>
          }
          subtitle="Regenerate whenever your Brand Brain changes."
        >
          <div className="space-y-6 text-center">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={`/app/brands/${brandId}/ideas`}
                className="inline-flex items-center justify-center rounded-full bg-brass px-8 py-4 text-base font-semibold text-charcoal shadow-md transition-all duration-200 hover:bg-brass/90 hover:scale-[1.02] active:scale-[0.98]"
              >
                Continue to Content ideas
              </Link>
              <Link
                href={`/app/brands/${brandId}/overview`}
                className="text-sm font-semibold text-charcoal/50 hover:text-charcoal transition-colors"
              >
                Back to overview
              </Link>
            </div>
            <form action={generateStrategyAction} className="pt-2">
              <input type="hidden" name="brandId" value={brandId} />
              <RegenerateStrategyButton />
            </form>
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
          {rk !== "complete" ? (
            <button
              type="button"
              onClick={goNext}
              className="rounded-full bg-charcoal px-8 py-4 text-base font-semibold text-[#faf8f5] shadow-md transition-all duration-200 hover:bg-charcoal/90 hover:scale-[1.02] active:scale-[0.98]"
            >
              Continue
            </button>
          ) : null}
        </div>
      ) : null}

      {rk !== "intro" ? (
        <p className="mt-6 text-center text-xs text-charcoal/40">
          Strategy · {rk === "complete" ? "Done" : "Review"}
        </p>
      ) : null}
    </WizardShell>
  );
}
