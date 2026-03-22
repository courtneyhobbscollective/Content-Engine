"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { generateBrandBrainAction } from "@/app/app/brands/[brandId]/actions";
import { FlowStageChips } from "@/components/wizard/FlowStageChips";
import {
  MilestoneCelebrateSequence,
  WizardCelebrateMark,
} from "@/components/wizard/MilestoneCelebrateSequence";
import { WizardShell } from "@/components/wizard/WizardShell";
import type { BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";

type PreStepKey = "intro" | "context" | "generate";
type ReviewStepKey = "intro" | "summary" | "positioning" | "tone" | "audience" | "examples" | "complete";

function GenerateBrainSubmitButton() {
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
          Generating Brand Brain…
        </span>
      ) : (
        "Generate Brand Brain"
      )}
    </button>
  );
}

function RegenerateSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="text-sm font-semibold text-charcoal/55 hover:text-charcoal underline-offset-2 hover:underline disabled:opacity-50"
    >
      {pending ? "Regenerating…" : "Regenerate from latest context"}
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

const inputHintClass = "text-sm text-charcoal/55 leading-snug";

export function BrandBrainWizard(props: {
  brandId: string;
  brandName: string;
  initialBrain: BrandBrainV1 | null;
  actionError?: string;
  schemaWarning?: string;
  /** After successful generate — same celebration as post–brand-create, before review steps. */
  entryCelebrate?: boolean;
}) {
  const { brandId, brandName, initialBrain, actionError, schemaWarning, entryCelebrate = false } = props;
  const router = useRouter();

  const [entryGate, setEntryGate] = useState<"celebrate" | "go">(() =>
    entryCelebrate && initialBrain ? "celebrate" : "go",
  );

  useEffect(() => {
    if (entryGate !== "celebrate") return;
    const t = window.setTimeout(() => {
      setEntryGate("go");
      router.replace(`/app/brands/${brandId}/brain`, { scroll: false });
    }, 1400);
    return () => window.clearTimeout(t);
  }, [entryGate, brandId, router]);

  const hasExamples = Boolean(
    initialBrain?.examples?.on_brand?.length || initialBrain?.examples?.off_brand?.length,
  );

  const reviewSteps: ReviewStepKey[] = useMemo(() => {
    const s: ReviewStepKey[] = ["intro", "summary", "positioning", "tone", "audience"];
    if (hasExamples) s.push("examples");
    s.push("complete");
    return s;
  }, [hasExamples]);

  /** Excluding intro + complete — for "Section x of y" labels. */
  const reviewContentTotal = Math.max(reviewSteps.length - 2, 1);

  const preSteps: PreStepKey[] = ["intro", "context", "generate"];

  const mode = initialBrain ? "review" : "pre";
  const steps = mode === "review" ? reviewSteps : preSteps;
  const [step, setStep] = useState(0);

  const stepKey = steps[step];
  const totalForProgress = Math.max(steps.length - 1, 1);
  const progress = step <= 0 ? 0 : Math.round((step / totalForProgress) * 100);

  const goNext = useCallback(() => {
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }, [steps.length]);

  const goBack = useCallback(() => {
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const milestoneStages = useMemo(
    () => [
      { label: "Brand setup", done: true },
      { label: "Brand Brain", done: mode === "review" },
      { label: "Strategy", done: false },
      { label: "Ideas", done: false },
    ],
    [mode],
  );

  const labelClass = "block text-sm font-medium text-charcoal/55 uppercase tracking-wide";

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

  /* --- Pre-generation flow --- */
  if (mode === "pre") {
    const sk = stepKey as PreStepKey;
    return (
      <WizardShell
        animateKey={`pre-${sk}-${step}`}
        progress={sk === "intro" ? null : progress}
        progressHint={sk === "intro" ? undefined : `${progress}%`}
        exitHref="/app/dashboard"
        exitLabel="← Dashboard"
        topBanner={topBanner}
      >
        {sk === "intro" ? (
          <div className="space-y-8 text-center">
            <FlowStageChips stages={milestoneStages} />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Step 2 · Brand Brain</p>
            <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
              Turn everything you added into a{" "}
              <span className="text-charcoal/70">single structured brain.</span>
            </h1>
            <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
              We&apos;ll synthesise your intake, website scan, social links, and any extracted documents into Brand
              Brain v1—tone, positioning, audience, and guardrails you can reuse everywhere.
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
              Step {step + 1} of {preSteps.length}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">What we&apos;ll use</h2>
            <p className={inputHintClass}>
              The model reads your saved brand record for <span className="font-medium text-charcoal/70">{brandName}</span>
              —form answers, sources, and text extracted from uploads. If a document is still extracting, it may not be
              included yet.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-charcoal/80 text-base">
              <li>Brand intake &amp; website scan from onboarding</li>
              <li>Website and social URLs as sources</li>
              <li>Extracted text from PDFs and files you uploaded</li>
            </ul>
          </div>
        ) : null}

        {sk === "generate" ? (
          <div className="space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
              Step {step + 1} of {preSteps.length}
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Generate Brand Brain</h2>
            <p className={inputHintClass}>
              This usually takes 20–60 seconds with a live API key. You&apos;ll review each section step-by-step on the
              next screen.
            </p>
            <form action={generateBrandBrainAction} className="space-y-2">
              <input type="hidden" name="brandId" value={brandId} />
              <GenerateBrainSubmitButton />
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

        {sk !== "intro" ? (
          <p className="mt-6 text-center text-xs text-charcoal/40">Brand Brain · interactive setup</p>
        ) : null}
      </WizardShell>
    );
  }

  /* --- Review flow (after generation) --- */
  const rk = stepKey as ReviewStepKey;
  const b = initialBrain!;

  return (
    <WizardShell
      animateKey={`rev-${rk}-${step}`}
      progress={rk === "intro" ? null : progress}
      progressHint={rk === "intro" ? undefined : `${progress}%`}
      exitHref="/app/dashboard"
      exitLabel="← Dashboard"
      topBanner={topBanner}
    >
      {rk === "intro" ? (
        <div className="space-y-8 text-center">
          <FlowStageChips stages={milestoneStages} />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Brand Brain ready</p>
          <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
            {brandName}
            <span className="text-charcoal/70"> — your Brand Brain is live.</span>
          </h1>
          <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
            Walk through each block at your pace. When you&apos;re happy, continue to Strategy—the next milestone in
            your flow.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90 active:scale-[0.98]"
            >
              Review sections
            </button>
            <form action={generateBrandBrainAction} className="inline-flex">
              <input type="hidden" name="brandId" value={brandId} />
              <RegenerateSubmitButton />
            </form>
          </div>
        </div>
      ) : null}

      {rk === "summary" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {step} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Brand summary</h2>
          <StepCard title="Overview">
            <p className="whitespace-pre-wrap text-charcoal/90">{b.brand_summary}</p>
          </StepCard>
        </div>
      ) : null}

      {rk === "positioning" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {step} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Positioning</h2>
          <div className="space-y-3">
            <StepCard title="Who we help">
              <p>{b.positioning.who_we_help}</p>
            </StepCard>
            <StepCard title="What we do">
              <p>{b.positioning.what_we_do}</p>
            </StepCard>
            <StepCard title="Why us">
              <p>{b.positioning.why_us}</p>
            </StepCard>
          </div>
        </div>
      ) : null}

      {rk === "tone" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {step} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Tone of voice</h2>
          <StepCard title="Adjectives">
            <p>{b.tone_of_voice.adjectives.join(", ")}</p>
          </StepCard>
          <div className="grid gap-3 sm:grid-cols-2">
            <StepCard title="Do">
              <ul className="list-disc pl-5 space-y-1">
                {b.tone_of_voice.dos.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </StepCard>
            <StepCard title="Don&apos;t">
              <ul className="list-disc pl-5 space-y-1">
                {b.tone_of_voice.donts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </StepCard>
          </div>
          <StepCard title="Banned phrases">
            {b.tone_of_voice.banned_phrases.length ? (
              <ul className="list-disc pl-5 space-y-1">
                {b.tone_of_voice.banned_phrases.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className="text-charcoal/55">None listed.</p>
            )}
          </StepCard>
          <p className={labelClass}>
            British English preference: {b.tone_of_voice.british_english ? "Yes" : "No"}
          </p>
        </div>
      ) : null}

      {rk === "audience" ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {step} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">Audience &amp; boundaries</h2>
          <StepCard title="Primary audience">
            <p>{b.audience.primary.join(", ")}</p>
          </StepCard>
          {b.audience.secondary?.length ? (
            <StepCard title="Secondary audience">
              <p>{b.audience.secondary.join(", ")}</p>
            </StepCard>
          ) : null}
          <StepCard title="Differentiators">
            <ul className="list-disc pl-5 space-y-1">
              {b.differentiators.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </StepCard>
          <StepCard title="Taboo topics">
            {b.taboo_topics?.length ? (
              <ul className="list-disc pl-5 space-y-1">
                {b.taboo_topics.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className="text-charcoal/55">None listed.</p>
            )}
          </StepCard>
        </div>
      ) : null}

      {rk === "examples" && hasExamples ? (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">
            Section {step} of {reviewContentTotal}
          </p>
          <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">On-brand examples</h2>
          {b.examples?.on_brand?.length ? (
            <StepCard title="On-brand">
              <ul className="list-disc pl-5 space-y-2">
                {b.examples.on_brand.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </StepCard>
          ) : null}
          {b.examples?.off_brand?.length ? (
            <StepCard title="Off-brand (avoid)">
              <ul className="list-disc pl-5 space-y-2">
                {b.examples.off_brand.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </StepCard>
          ) : null}
        </div>
      ) : null}

      {rk === "complete" ? (
        <MilestoneCelebrateSequence
          kicker="Milestone complete"
          headline={
            <>
              <span className="text-charcoal/80">Brand Brain</span>{" "}
              <span className="text-charcoal">ready for Strategy</span>
            </>
          }
          subtitle="Regenerate anytime from this tab when your sources change."
        >
          <div className="space-y-6 text-center">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={`/app/brands/${brandId}/strategy`}
                className="inline-flex items-center justify-center rounded-full bg-brass px-8 py-4 text-base font-semibold text-charcoal shadow-md transition-all duration-200 hover:bg-brass/90 hover:scale-[1.02] active:scale-[0.98]"
              >
                Continue to Strategy
              </Link>
              <Link
                href={`/app/brands/${brandId}/overview`}
                className="text-sm font-semibold text-charcoal/50 hover:text-charcoal transition-colors"
              >
                Back to overview
              </Link>
            </div>
            <form action={generateBrandBrainAction} className="pt-2">
              <input type="hidden" name="brandId" value={brandId} />
              <RegenerateSubmitButton />
            </form>
          </div>
        </MilestoneCelebrateSequence>
      ) : null}

      {rk !== "intro" ? (
        <div className="mt-12 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={goBack}
            disabled={step <= 0}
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
          Brand Brain · {rk === "complete" ? "Done" : "Review"}
        </p>
      ) : null}
    </WizardShell>
  );
}
