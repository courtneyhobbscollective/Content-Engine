import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Shared Typeform-style frame: exit link, optional progress bar, animated card.
 */
export function WizardShell(props: {
  progress: number | null;
  progressHint?: string;
  exitHref?: string;
  exitLabel?: string;
  topBanner?: ReactNode;
  animateKey: string | number;
  children: ReactNode;
  /** Outer column width (default: narrow Typeform-style column). */
  maxWidthClass?: string;
  className?: string;
}) {
  const {
    progress,
    progressHint,
    exitHref = "/app/dashboard",
    exitLabel = "← Exit",
    topBanner,
    animateKey,
    children,
    maxWidthClass = "max-w-2xl",
    className = "",
  } = props;

  return (
    <div
      className={`min-h-[calc(100vh-8rem)] flex flex-col items-center justify-start py-6 md:py-10 px-4 ${className}`}
    >
      <div className={`w-full ${maxWidthClass}`}>
        <div className="mb-8 flex items-center gap-4">
          <Link
            href={exitHref}
            className="text-sm text-charcoal/50 hover:text-brass transition-colors shrink-0"
          >
            {exitLabel}
          </Link>
          {progress !== null ? (
            <>
              <div className="flex-1 h-1.5 rounded-full bg-charcoal/10 overflow-hidden">
                <div
                  className="h-full bg-brass rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-charcoal/45 tabular-nums w-10 text-right">
                {progressHint ?? `${progress}%`}
              </span>
            </>
          ) : (
            <div className="flex-1" />
          )}
        </div>

        {topBanner}

        <div
          key={String(animateKey)}
          className="animate-wizard-step rounded-3xl border border-charcoal/8 bg-white/90 shadow-[0_24px_80px_-24px_rgba(45,45,45,0.2)] backdrop-blur-sm px-6 py-10 md:px-12 md:py-14"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
