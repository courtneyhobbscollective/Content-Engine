"use client";

import { useEffect, useState, type ReactNode } from "react";

export function WizardCelebrateMark(props: {
  kicker: string;
  headline: ReactNode;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center text-center space-y-8 ${props.className ?? ""}`}>
      <div
        className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 shadow-inner border-4 border-emerald-200/80 wizard-success-check"
        aria-hidden
      >
        <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800/80">{props.kicker}</p>
        <h2 className="text-3xl md:text-4xl font-semibold text-charcoal leading-tight">{props.headline}</h2>
        {props.subtitle ? <p className="text-lg text-charcoal/55 max-w-md mx-auto">{props.subtitle}</p> : null}
      </div>
    </div>
  );
}

/**
 * Plays the same success animation as post–brand-create welcome, then reveals children (with step-in motion).
 */
export function MilestoneCelebrateSequence(props: {
  kicker: string;
  headline: ReactNode;
  subtitle?: string;
  durationMs?: number;
  children: ReactNode;
}) {
  const { kicker, headline, subtitle, durationMs = 1400, children } = props;
  const [phase, setPhase] = useState<"celebrate" | "content">("celebrate");

  useEffect(() => {
    const t = window.setTimeout(() => setPhase("content"), durationMs);
    return () => window.clearTimeout(t);
  }, [durationMs]);

  if (phase === "celebrate") {
    return (
      <div className="animate-wizard-step">
        <WizardCelebrateMark kicker={kicker} headline={headline} subtitle={subtitle} />
      </div>
    );
  }

  return <div className="animate-wizard-step w-full">{children}</div>;
}
