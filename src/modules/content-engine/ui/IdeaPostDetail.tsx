import type { ContentIdeaV1 } from "@/modules/content-engine/schemas/content-idea";

function MetaTag({ label }: { label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-md border border-charcoal/[0.08] bg-charcoal/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-charcoal/45">
      {label}
    </span>
  );
}

function formatPlatformLabel(platform: ContentIdeaV1["platform"]) {
  if (platform === "all") return "All platforms";
  if (platform === "linkedin") return "LinkedIn";
  return platform.charAt(0).toUpperCase() + platform.slice(1);
}

type MetaLinesProps = {
  idea: ContentIdeaV1;
  className?: string;
};

/** Pillar + platform lines (matches idea card summary). */
export function IdeaPostMetaLines({ idea, className = "" }: MetaLinesProps) {
  return (
    <div className={`space-y-1.5 text-[11px] leading-snug ${className}`}>
      <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <MetaTag label="Content Pillar:" />
        <span className="text-charcoal/65 min-w-0">{idea.pillar_title}</span>
      </p>
      <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <MetaTag label="Platform:" />
        <span className="text-charcoal/65">{formatPlatformLabel(idea.platform)}</span>
      </p>
    </div>
  );
}

type ExpandedProps = {
  idea: ContentIdeaV1;
  /** `card` = bordered panel under grid card summary; `plain` = modal / standalone */
  surface?: "card" | "plain";
  className?: string;
};

/** Post copy, hook/CTA, tags, rationale — same as expanded `<details>` on the ideas grid. */
export function IdeaPostExpandedFields({ idea, surface = "card", className = "" }: ExpandedProps) {
  const caption = idea.draft_caption ?? idea.brief;

  const wrap =
    surface === "card"
      ? "border-t border-charcoal/[0.06] bg-[#faf8f5]/35 px-3 pb-3 pt-2.5"
      : "pt-0";

  return (
    <div
      className={`space-y-3 text-[13px] text-charcoal/85 leading-snug ${wrap} ${className}`}
    >
      <div>
        <p className="text-[10px] font-medium text-charcoal/35 mb-1">Post copy</p>
        <p className="whitespace-pre-wrap text-charcoal/90 leading-relaxed">{caption}</p>
      </div>

      <div className="text-xs text-charcoal/70 space-y-1.5 border-t border-charcoal/[0.05] pt-2.5">
        <p>
          <span className="text-charcoal/38">Hook · </span>
          {idea.hook}
        </p>
        <p>
          <span className="text-charcoal/38">CTA · </span>
          {idea.call_to_action}
        </p>
      </div>

      {(idea.hashtags ?? []).length > 0 ? (
        <p className="text-[11px] text-charcoal/55 border-t border-charcoal/[0.05] pt-2.5 leading-relaxed">
          {(idea.hashtags ?? []).map((tag) => `#${tag.replace(/^#/, "")}`).join(" ")}
        </p>
      ) : null}

      <details className="group/rationale rounded-md border border-charcoal/[0.07] bg-white/90 [&_summary::-webkit-details-marker]:hidden">
        <summary className="cursor-pointer list-none flex items-center justify-between gap-2 px-2.5 py-2 text-left text-[11px] text-charcoal/45 hover:bg-charcoal/[0.02]">
          <span>Why this fits</span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-charcoal/10 bg-[#faf8f5] text-charcoal/35 transition-transform group-open/rationale:rotate-180">
            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </span>
        </summary>
        <p className="border-t border-charcoal/[0.05] px-2.5 pb-2.5 pt-2 text-xs text-charcoal/65 leading-relaxed">
          {idea.rationale ?? idea.angle}
        </p>
      </details>
    </div>
  );
}
