"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, useTransition } from "react";
import { createWorkspaceAction } from "@/app/app/workspaces/new/actions";
import { WizardShell } from "@/components/wizard/WizardShell";

/**
 * Same stepped, animated pattern as new brand — first touchpoint in the app.
 */
export function NewWorkspaceWizard() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [isPending, startTransition] = useTransition();

  const canProceed = useMemo(() => {
    if (step === 0) return true;
    return name.trim().length >= 2;
  }, [step, name]);

  const progress = step === 0 ? null : 100;
  const progressHint = step === 0 ? undefined : "100%";

  const goNext = useCallback(() => {
    if (!canProceed) return;
    setStep((s) => Math.min(s + 1, 1));
  }, [canProceed]);

  const goBack = useCallback(() => {
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const onSubmit = () => {
    if (name.trim().length < 2) return;
    const fd = new FormData();
    fd.set("name", name.trim());
    startTransition(() => {
      void createWorkspaceAction(fd);
    });
  };

  const inputClass =
    "mt-3 w-full rounded-2xl border-2 border-charcoal/10 bg-white px-5 py-4 text-lg text-charcoal shadow-sm transition-all duration-200 placeholder:text-charcoal/35 focus:border-brass focus:outline-none focus:ring-4 focus:ring-brass/15";

  return (
    <WizardShell
      animateKey={step}
      progress={progress}
      progressHint={progressHint}
      exitHref="/app/dashboard"
      exitLabel="← Exit"
    >
      {step === 0 ? (
        <div className="space-y-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Workspace</p>
          <h1 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">
            First, name your workspace
            <span className="text-charcoal/70"> — one team or client per space.</span>
          </h1>
          <p className="text-lg text-charcoal/60 max-w-md mx-auto leading-relaxed">
            You&apos;ll add brands inside this workspace. You can create more workspaces anytime.
          </p>
          <button
            type="button"
            onClick={goNext}
            className="mt-4 inline-flex items-center justify-center rounded-full bg-charcoal px-10 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90 active:scale-[0.98]"
          >
            Continue
          </button>
          <p className="text-sm text-charcoal/45">
            Already have one?{" "}
            <Link href="/app/dashboard" className="text-brass hover:underline font-medium">
              Go to dashboard
            </Link>
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/45">Almost there</p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">
              What should we call this workspace?
            </h2>
            <p className="text-charcoal/55 text-base pt-1">e.g. your studio name or client name.</p>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && name.trim().length >= 2) {
                  e.preventDefault();
                  onSubmit();
                }
              }}
              className={inputClass}
              placeholder="e.g. Court & Co"
              aria-label="Workspace name"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-4">
            <button
              type="button"
              onClick={goBack}
              className="rounded-full px-6 py-3 text-sm font-semibold text-charcoal/55 transition-colors hover:text-charcoal"
            >
              Back
            </button>
            <button
              type="button"
              disabled={isPending || name.trim().length < 2}
              onClick={onSubmit}
              className="rounded-full bg-brass px-8 py-4 text-base font-semibold text-charcoal shadow-md transition-all duration-200 hover:bg-brass/90 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isPending ? (
                <>
                  <span className="h-4 w-4 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin" />
                  Creating…
                </>
              ) : (
                "Create workspace"
              )}
            </button>
          </div>
        </div>
      )}
    </WizardShell>
  );
}
