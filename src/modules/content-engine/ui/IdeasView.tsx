import type { ContentIdeaFormat, ContentIdeaV1 } from "@/modules/content-engine/schemas/content-idea";
import { IdeaPostExpandedFields, IdeaPostMetaLines } from "@/modules/content-engine/ui/IdeaPostDetail";

type Props = {
  ideas: ContentIdeaV1[];
};

/** Stable order for grouping (matches generation form). */
const FORMAT_GROUP_ORDER: ContentIdeaFormat[] = [
  "graphic",
  "carousel",
  "short_video",
  "longform",
  "image",
];

function formatLabel(format: ContentIdeaV1["suggested_format"]) {
  if (format === "short_video") return "Short video";
  if (format === "longform") return "Longform";
  if (format === "graphic") return "Graphic";
  if (format === "carousel") return "Carousel";
  return "Image";
}

function sortWithinGroup(a: ContentIdeaV1, b: ContentIdeaV1) {
  const byPillar = a.pillar_title.localeCompare(b.pillar_title);
  if (byPillar !== 0) return byPillar;
  return (a.priority ?? 999) - (b.priority ?? 999);
}

function groupIdeasByFormat(ideas: ContentIdeaV1[]): { format: ContentIdeaFormat; ideas: ContentIdeaV1[] }[] {
  const bucket = new Map<ContentIdeaFormat, ContentIdeaV1[]>();
  for (const idea of ideas) {
    const f = idea.suggested_format;
    const list = bucket.get(f) ?? [];
    list.push(idea);
    bucket.set(f, list);
  }
  bucket.forEach((list) => {
    list.sort(sortWithinGroup);
  });

  const ordered: { format: ContentIdeaFormat; ideas: ContentIdeaV1[] }[] = [];
  const seen = new Set<ContentIdeaFormat>();
  for (const f of FORMAT_GROUP_ORDER) {
    const list = bucket.get(f);
    if (list?.length) {
      ordered.push({ format: f, ideas: list });
      seen.add(f);
    }
  }
  Array.from(bucket.entries()).forEach(([format, list]) => {
    if (!seen.has(format) && list.length) {
      ordered.push({ format, ideas: list });
    }
  });
  return ordered;
}

/** Busy-manager scan: tight preview; open for copy-ready caption first, then extras. */
function IdeaGridCard({ idea }: { idea: ContentIdeaV1 }) {
  return (
    <details
      className="group/idea rounded-lg border border-charcoal/[0.09] bg-white shadow-[0_1px_2px_rgba(45,45,45,0.04)] overflow-hidden transition-colors hover:border-charcoal/14 open:border-charcoal/12 open:shadow-sm"
      data-idea-id={idea.id}
    >
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <div className="px-3 py-3 sm:px-3.5 sm:py-3.5 text-left">
          <div className="flex justify-between gap-2 items-start">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-charcoal leading-snug line-clamp-2">{idea.title}</h3>
              <div className="mt-1.5">
                <IdeaPostMetaLines idea={idea} />
              </div>
            </div>
            <span className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full border border-charcoal/10 bg-white text-charcoal/40 shadow-sm transition-transform duration-200 group-open/idea:rotate-180">
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
          </div>
        </div>
      </summary>

      <IdeaPostExpandedFields idea={idea} surface="card" />
    </details>
  );
}

export function IdeasView(props: Props) {
  const ideas = [...props.ideas];
  const groups = groupIdeasByFormat(ideas);

  if (ideas.length === 0) {
    return <p className="text-sm text-charcoal/60">No ideas yet.</p>;
  }

  return (
    <div className="w-full min-w-0 space-y-10">
      <p className="text-sm text-charcoal/50 leading-relaxed">
        Open a format, then a card: <span className="font-medium text-charcoal/60">Post copy</span> first, then hook/CTA
        and tags. Expand <span className="font-medium text-charcoal/60">Why this fits</span> only if you need the
        rationale.
      </p>

      <div className="space-y-3">
        {groups.map(({ format, ideas: groupIdeas }) => (
          <details
            key={format}
            className="group/asset rounded-2xl border border-charcoal/10 bg-white/50 overflow-hidden transition-colors open:border-charcoal/14 open:bg-white/80 open:shadow-[0_4px_24px_rgba(45,45,45,0.06)]"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-4 px-4 py-4 text-left hover:bg-[#faf8f5]/70 transition-colors [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h3 className="text-base font-semibold text-charcoal">{formatLabel(format)}</h3>
                <span className="text-sm text-charcoal/45 tabular-nums">({groupIdeas.length})</span>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-charcoal/10 bg-white text-charcoal/40 shadow-sm transition-transform duration-200 group-open/asset:rotate-180">
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </summary>

            <div className="border-t border-charcoal/10 bg-[#faf8f5]/20 px-4 pb-5 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {groupIdeas.map((idea) => (
                  <IdeaGridCard key={idea.id} idea={idea} />
                ))}
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
