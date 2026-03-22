"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BrandSubNav } from "@/components/BrandSubNav";

export function BrandFlowShell(props: {
  brandId: string;
  brandName: string;
  brandDetailLine: string;
  aiMode: string;
  pendingExtractions: number;
  children: ReactNode;
}) {
  const { brandId, brandName, brandDetailLine, aiMode, pendingExtractions, children } = props;
  const pathname = usePathname();
  const isWelcome = pathname?.endsWith("/welcome") ?? false;
  /** Full-page stepped wizards — compact header, full width, no sub-nav under WizardShell. */
  const isFlowWizardPage = Boolean(
    pathname?.match(/\/brands\/[^/]+\/(brain|strategy|ideas)(?:\/|$)/),
  );

  if (isWelcome) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="space-y-1">
          <Link href="/app/dashboard" className="text-sm text-brass hover:underline">
            ← Dashboard
          </Link>
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/40">New brand</p>
          <h1 className="text-xl font-semibold text-charcoal">{brandName}</h1>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className={`space-y-5 ${isFlowWizardPage ? "max-w-none" : "max-w-4xl"}`}>
      <div className="space-y-2">
        <Link href="/app/dashboard" className="text-sm text-brass hover:underline">
          ← Dashboard
        </Link>
        {isFlowWizardPage ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/40">{brandName}</p>
            <p className="text-sm text-charcoal/55">{brandDetailLine}</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold text-charcoal">{brandName}</h1>
            <p className="text-sm text-charcoal/70">{brandDetailLine}</p>
          </>
        )}
      </div>

      {aiMode === "mock" ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-charcoal/90">
          <strong className="text-charcoal">Content AI: demo mode</strong> — no usable{" "}
          <code className="text-xs bg-white/80 px-1 rounded">OPENAI_API_KEY</code> on this server. Brand Brain,
          Strategy, and Ideas use <strong>placeholder</strong> outputs, not your docs. Add a key in{" "}
          <code className="text-xs bg-white/80 px-1 rounded">.env.local</code> and restart{" "}
          <code className="text-xs bg-white/80 px-1 rounded">npm run dev</code>.
        </div>
      ) : null}

      {aiMode === "live" ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-charcoal/90">
          <strong className="text-charcoal">Content AI: OpenAI</strong> (live). Ideas use your saved Brand Brain,
          Strategy, pillars, intake, and extracted docs.
          {pendingExtractions > 0 ? (
            <span className="block mt-2 text-charcoal/75">
              {pendingExtractions} document(s) are not extracted yet; the model only sees text from successful
              extractions.
            </span>
          ) : null}
        </div>
      ) : null}

      {!isFlowWizardPage ? <BrandSubNav brandId={brandId} /> : null}

      {children}
    </div>
  );
}
