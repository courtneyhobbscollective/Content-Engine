"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FlowStageChips } from "@/components/wizard/FlowStageChips";
import { WizardCelebrateMark } from "@/components/wizard/MilestoneCelebrateSequence";

type Phase = "celebrate" | "next";

export function BrandWelcomeClient(props: { brandId: string; brandName: string }) {
  const { brandId, brandName } = props;
  const [phase, setPhase] = useState<Phase>("celebrate");

  useEffect(() => {
    const t = window.setTimeout(() => setPhase("next"), 1400);
    return () => window.clearTimeout(t);
  }, []);

  const base = `/app/brands/${brandId}`;

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-8">
      {phase === "celebrate" ? (
        <div className="animate-wizard-step w-full flex justify-center">
          <WizardCelebrateMark
            kicker="All set"
            headline={
              <>
                <span className="text-charcoal/80">Welcome,</span>{" "}
                <span className="text-charcoal">{brandName}</span>
              </>
            }
            subtitle="Your brand workspace is ready."
          />
        </div>
      ) : (
        <div className="w-full max-w-lg space-y-10 text-center animate-wizard-step">
          <div className="space-y-3">
            <FlowStageChips
              stages={[
                { label: "Brand setup", done: true },
                { label: "Brand Brain" },
                { label: "Strategy" },
                { label: "Ideas" },
              ]}
              className="mb-1"
            />
            <p className="text-xs font-semibold uppercase tracking-widest text-brass">Next step</p>
            <h2 className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">
              Ready to build your Brand Brain?
            </h2>
            <p className="text-base text-charcoal/60 leading-relaxed">
              We&apos;ll pull from your website, sources, and anything you uploaded—then you can move on to
              strategy and content ideas.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center items-stretch sm:items-center">
            <Link
              href={`${base}/brain`}
              className="inline-flex justify-center rounded-full bg-charcoal px-8 py-4 text-base font-semibold text-[#faf8f5] shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:bg-charcoal/90 active:scale-[0.98]"
            >
              Continue to Brand Brain
            </Link>
            <Link
              href={`${base}/overview`}
              className="inline-flex justify-center rounded-full border-2 border-charcoal/15 bg-white px-8 py-4 text-base font-semibold text-charcoal/75 transition-colors hover:border-brass/40 hover:text-charcoal"
            >
              I&apos;ll explore first
            </Link>
          </div>

          <p className="text-xs text-charcoal/40">
            You can open <span className="font-medium text-charcoal/55">Brand Brain</span> anytime from this
            brand&apos;s tabs after you leave this screen.
          </p>
        </div>
      )}
    </div>
  );
}
