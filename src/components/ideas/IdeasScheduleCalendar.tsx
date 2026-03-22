"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  buildPostingSchedule,
  clampDateToRange,
  formatDayKey,
  monthGrid,
  parsePlanningPeriodRange,
  startOfDay,
} from "@/lib/ideas-schedule";
import { IdeaPostExpandedFields, IdeaPostMetaLines } from "@/modules/content-engine/ui/IdeaPostDetail";
import type { ContentIdeaV1 } from "@/modules/content-engine/schemas/content-idea";

function formatShortFormat(f: ContentIdeaV1["suggested_format"]) {
  if (f === "short_video") return "Video";
  if (f === "longform") return "Long";
  if (f === "graphic") return "Graphic";
  if (f === "carousel") return "Carousel";
  return "Image";
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type Props = {
  ideas: ContentIdeaV1[];
  planningPeriodLabel: string;
  planningPeriodType: "month" | "campaign";
};

/** Full posting calendar UI for the ideas review flow (wizard step, not a modal). */
export function IdeasScheduleCalendarPanel(props: Props) {
  const { ideas, planningPeriodLabel, planningPeriodType } = props;

  const [activeIdea, setActiveIdea] = useState<ContentIdeaV1 | null>(null);

  const openIdea = useCallback((idea: ContentIdeaV1) => {
    setActiveIdea(idea);
  }, []);

  const closeIdea = useCallback(() => {
    setActiveIdea(null);
  }, []);

  useEffect(() => {
    if (!activeIdea) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeIdea();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIdea, closeIdea]);

  useEffect(() => {
    if (!activeIdea) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [activeIdea]);

  const { periodStart, periodEnd } = useMemo(
    () => parsePlanningPeriodRange(planningPeriodLabel, planningPeriodType),
    [planningPeriodLabel, planningPeriodType],
  );

  const defaultStartStr = useMemo(() => {
    const today = startOfDay(new Date());
    const clamped = clampDateToRange(today, periodStart, periodEnd);
    return clamped.toISOString().slice(0, 10);
  }, [periodStart, periodEnd]);

  const [postingStartStr, setPostingStartStr] = useState(defaultStartStr);
  const [weekdaysOnly, setWeekdaysOnly] = useState(true);

  const [calendarYM, setCalendarYM] = useState(() => {
    const d = startOfDay(new Date(defaultStartStr + "T12:00:00"));
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  useEffect(() => {
    const d = startOfDay(new Date(postingStartStr + "T12:00:00"));
    setCalendarYM({ y: d.getFullYear(), m: d.getMonth() });
  }, [postingStartStr]);

  const schedule = useMemo(() => {
    const postingStartDate = startOfDay(new Date(postingStartStr + "T12:00:00"));
    return buildPostingSchedule({
      ideas,
      planningPeriodLabel,
      planningPeriodType,
      postingStartDate,
      weekdaysOnly,
    });
  }, [ideas, planningPeriodLabel, planningPeriodType, postingStartStr, weekdaysOnly]);

  const gridRows = useMemo(() => monthGrid(calendarYM.y, calendarYM.m), [calendarYM]);
  const gridFlat = useMemo(() => gridRows.flat(), [gridRows]);

  const monthLabel = new Date(calendarYM.y, calendarYM.m, 1).toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
  });

  const canPrev =
    calendarYM.y > periodStart.getFullYear() ||
    (calendarYM.y === periodStart.getFullYear() && calendarYM.m > periodStart.getMonth());

  const canNext =
    calendarYM.y < periodEnd.getFullYear() ||
    (calendarYM.y === periodEnd.getFullYear() && calendarYM.m < periodEnd.getMonth());

  function shiftMonth(delta: number) {
    setCalendarYM((prev) => {
      const d = new Date(prev.y, prev.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  }

  if (ideas.length === 0) return null;

  /** Portaled to `document.body` so `position: fixed` covers the viewport (wizard card uses transforms that break nested fixed overlays). */
  const ideaModal =
    activeIdea && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-charcoal/40 backdrop-blur-[2px] overflow-y-auto overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-labelledby="idea-post-detail-title"
            onClick={closeIdea}
          >
            <div
              className="w-full max-w-lg max-h-[min(90dvh,760px)] sm:max-h-[min(90vh,760px)] my-auto overflow-hidden flex flex-col rounded-t-2xl sm:rounded-2xl border border-charcoal/10 bg-[#faf8f5] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-charcoal/10 bg-white/90 shrink-0">
                <div className="min-w-0 pr-2">
                  <h2
                    id="idea-post-detail-title"
                    className="text-lg font-semibold text-charcoal leading-snug"
                  >
                    {activeIdea.title}
                  </h2>
                  <div className="mt-2">
                    <IdeaPostMetaLines idea={activeIdea} className="text-xs sm:text-[11px]" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeIdea}
                  className="shrink-0 rounded-full p-2 text-charcoal/45 hover:bg-charcoal/5 hover:text-charcoal"
                  aria-label="Close"
                >
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
              <div className="overflow-y-auto px-5 py-4 flex-1 min-h-0">
                <IdeaPostExpandedFields idea={activeIdea} surface="plain" className="text-[13px]" />
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="space-y-6">
      {ideaModal}
      <header className="space-y-2 border-b border-charcoal/10 pb-6">
        <h2 id="ideas-schedule-title" className="text-2xl md:text-3xl font-semibold text-charcoal leading-snug">
          Posting calendar
        </h2>
        <p className="text-sm text-charcoal/55 leading-relaxed max-w-2xl">
          Suggested spread for <span className="font-medium text-charcoal/70">{planningPeriodLabel}</span>. Order mixes
          asset types; dates spread from your start day through the end of the period.
        </p>
      </header>

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 sm:items-end">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-charcoal/70">Posting starts</span>
            <input
              type="date"
              value={postingStartStr}
              min={toDateInputValue(periodStart)}
              max={toDateInputValue(periodEnd)}
              onChange={(e) => setPostingStartStr(e.target.value)}
              className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-charcoal text-sm shadow-sm focus:border-brass focus:outline-none focus:ring-2 focus:ring-brass/20"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-charcoal/70 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={weekdaysOnly}
              onChange={(e) => setWeekdaysOnly(e.target.checked)}
              className="rounded border-charcoal/25 text-charcoal focus:ring-brass"
            />
            Weekdays only (skip Sat–Sun)
          </label>
        </div>

        <p className="text-xs text-charcoal/45">
          {schedule.postingDays.length} posting day
          {schedule.postingDays.length === 1 ? "" : "s"} in range · {ideas.length} ideas · order mixes formats across
          the schedule.
        </p>

        <div className="rounded-2xl border border-charcoal/10 bg-white p-3 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => shiftMonth(-1)}
              className="rounded-lg px-2 py-1 text-sm font-medium text-charcoal/55 hover:bg-charcoal/5 disabled:opacity-30"
            >
              ←
            </button>
            <p className="text-sm font-semibold text-charcoal">{monthLabel}</p>
            <button
              type="button"
              disabled={!canNext}
              onClick={() => shiftMonth(1)}
              className="rounded-lg px-2 py-1 text-sm font-medium text-charcoal/55 hover:bg-charcoal/5 disabled:opacity-30"
            >
              →
            </button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold uppercase tracking-wide text-charcoal/40 mb-1">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {gridFlat.map((cell, i) => {
              if (!cell) {
                return <div key={`empty-${i}`} className="min-h-[4.5rem] rounded-lg bg-transparent" />;
              }
              const key = formatDayKey(cell);
              const inPeriod = cell >= startOfDay(periodStart) && cell <= startOfDay(periodEnd);
              const postingStart = startOfDay(new Date(postingStartStr + "T12:00:00"));
              const afterStart = cell >= postingStart;
              const slot = inPeriod && afterStart ? schedule.byDay.get(key) : undefined;
              const isToday = formatDayKey(startOfDay(new Date())) === key;

              return (
                <div
                  key={key}
                  className={`min-h-[4.5rem] rounded-lg border px-1 py-1 text-left flex flex-col gap-0.5 ${
                    !inPeriod
                      ? "border-charcoal/[0.04] bg-charcoal/[0.02] opacity-50"
                      : slot?.length
                        ? "border-brass/30 bg-brass/[0.06]"
                        : afterStart
                          ? "border-charcoal/[0.08] bg-white"
                          : "border-charcoal/[0.06] bg-charcoal/[0.02]"
                  } ${isToday ? "ring-1 ring-charcoal/15" : ""}`}
                >
                  <span className="text-[10px] font-semibold tabular-nums text-charcoal/55">{cell.getDate()}</span>
                  {slot?.length ? (
                    <div className="flex flex-col gap-0.5 overflow-hidden min-h-0">
                      {slot.map((idea) => (
                        <button
                          key={idea.id}
                          type="button"
                          title={idea.title}
                          onClick={(e) => {
                            e.stopPropagation();
                            openIdea(idea);
                          }}
                          className="truncate rounded px-0.5 text-left text-[9px] font-medium leading-tight text-charcoal/80 bg-white/80 border border-charcoal/8 cursor-pointer transition-colors hover:bg-white hover:border-charcoal/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-brass/40"
                        >
                          <span className="text-charcoal/45">{formatShortFormat(idea.suggested_format)}</span> ·{" "}
                          {idea.title}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-charcoal/10 bg-white/80 px-4 py-3 text-xs text-charcoal/55 space-y-2">
          <p className="font-medium text-charcoal/65">Suggested order (mixed formats)</p>
          <ol className="list-decimal pl-4 space-y-1 max-h-32 overflow-y-auto">
            {schedule.orderedIdeas.map((idea, idx) => (
              <li key={idea.id}>
                <button
                  type="button"
                  onClick={() => openIdea(idea)}
                  className="text-left underline-offset-2 hover:underline text-charcoal/70 hover:text-charcoal focus:outline-none focus-visible:ring-2 focus-visible:ring-brass/40 rounded"
                >
                  <span className="text-charcoal/40">{idx + 1}.</span>{" "}
                  <span className="text-charcoal/45">{formatShortFormat(idea.suggested_format)}</span> — {idea.title}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
