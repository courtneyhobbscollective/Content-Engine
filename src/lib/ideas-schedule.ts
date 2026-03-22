import type { ContentIdeaFormat, ContentIdeaV1 } from "@/modules/content-engine/schemas/content-idea";

const FORMAT_ORDER: ContentIdeaFormat[] = [
  "graphic",
  "carousel",
  "short_video",
  "longform",
  "image",
];

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

/**
 * Parse labels like "March 2025" (en-GB style) into the calendar month range.
 */
export function parsePlanningPeriodRange(
  planningPeriodLabel: string,
  planningPeriodType: "month" | "campaign",
): { periodStart: Date; periodEnd: Date } {
  const trimmed = planningPeriodLabel.trim();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  const yearPart = parts.find((p) => /^\d{4}$/.test(p));
  const year = yearPart ? parseInt(yearPart, 10) : new Date().getFullYear();
  const monthPart = parts.find((p) => !/^\d{4}$/.test(p)) ?? "";

  let monthIdx = MONTHS.indexOf(monthPart.toLowerCase());
  if (monthIdx < 0) {
    const tryDate = Date.parse(`${trimmed} 1`);
    if (!Number.isNaN(tryDate)) {
      const d = new Date(tryDate);
      monthIdx = d.getMonth();
    } else {
      monthIdx = new Date().getMonth();
    }
  }

  const periodStart = startOfDay(new Date(year, monthIdx, 1));
  let periodEnd: Date;
  if (planningPeriodType === "month") {
    periodEnd = endOfDay(new Date(year, monthIdx + 1, 0));
  } else {
    periodEnd = endOfDay(new Date(year, monthIdx + 1, 0));
  }
  return { periodStart, periodEnd };
}

/** Round-robin across formats so adjacent posts vary by asset type when possible. */
export function interleaveIdeasByFormat(ideas: ContentIdeaV1[]): ContentIdeaV1[] {
  const buckets = new Map<ContentIdeaFormat, ContentIdeaV1[]>();
  for (const idea of ideas) {
    const f = idea.suggested_format;
    const list = buckets.get(f) ?? [];
    list.push(idea);
    buckets.set(f, list);
  }
  const seen = new Set<ContentIdeaFormat>();
  const orderedKeys: ContentIdeaFormat[] = [];
  for (const f of FORMAT_ORDER) {
    if (buckets.has(f)) {
      orderedKeys.push(f);
      seen.add(f);
    }
  }
  Array.from(buckets.keys()).forEach((f) => {
    if (!seen.has(f)) orderedKeys.push(f);
  });
  const arrays = orderedKeys.map((k) => buckets.get(k)!);
  const maxLen = Math.max(0, ...arrays.map((a) => a.length));
  const out: ContentIdeaV1[] = [];
  for (let i = 0; i < maxLen; i++) {
    for (const arr of arrays) {
      if (i < arr.length) out.push(arr[i]);
    }
  }
  return out;
}

export function listPostingDays(periodStart: Date, periodEnd: Date, weekdaysOnly: boolean): Date[] {
  const days: Date[] = [];
  const cur = startOfDay(new Date(periodStart));
  const end = startOfDay(new Date(periodEnd));
  if (cur > end) return days;
  while (cur <= end) {
    const dow = cur.getDay();
    if (!weekdaysOnly || (dow !== 0 && dow !== 6)) {
      days.push(new Date(cur));
    }
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

export function clampDateToRange(d: Date, min: Date, max: Date): Date {
  const t = startOfDay(d).getTime();
  const a = startOfDay(min).getTime();
  const b = startOfDay(max).getTime();
  return new Date(Math.min(Math.max(t, a), b));
}

/**
 * Spread ideas across posting days (even distribution). Multiple ideas can share a day.
 */
export function assignIdeasToPostingDays(
  orderedIdeas: ContentIdeaV1[],
  postingDays: Date[],
): Map<string, ContentIdeaV1[]> {
  const map = new Map<string, ContentIdeaV1[]>();
  const n = orderedIdeas.length;
  const d = postingDays.length;
  if (n === 0 || d === 0) return map;

  for (let i = 0; i < n; i++) {
    const dayIdx = Math.min(Math.floor((i * d) / n), d - 1);
    const day = postingDays[dayIdx];
    const key = day.toISOString().slice(0, 10);
    const list = map.get(key) ?? [];
    list.push(orderedIdeas[i]);
    map.set(key, list);
  }
  return map;
}

export type ScheduleBuildInput = {
  ideas: ContentIdeaV1[];
  planningPeriodLabel: string;
  planningPeriodType: "month" | "campaign";
  postingStartDate: Date;
  weekdaysOnly: boolean;
};

export function buildPostingSchedule(input: ScheduleBuildInput): {
  periodStart: Date;
  periodEnd: Date;
  postingDays: Date[];
  byDay: Map<string, ContentIdeaV1[]>;
  orderedIdeas: ContentIdeaV1[];
} {
  const { periodStart, periodEnd } = parsePlanningPeriodRange(input.planningPeriodLabel, input.planningPeriodType);
  const start = clampDateToRange(input.postingStartDate, periodStart, periodEnd);
  const postingDays = listPostingDays(start, periodEnd, input.weekdaysOnly);
  const orderedIdeas = interleaveIdeasByFormat(input.ideas);
  const byDay = assignIdeasToPostingDays(orderedIdeas, postingDays);
  return { periodStart, periodEnd, postingDays, byDay, orderedIdeas };
}

/** Calendar month grid: 6 rows × 7 cols; null = outside month. */
export function monthGrid(year: number, monthIndex: number): (Date | null)[][] {
  const first = new Date(year, monthIndex, 1);
  const startPad = (first.getDay() + 6) % 7;
  const lastDate = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= lastDate; d++) {
    cells.push(startOfDay(new Date(year, monthIndex, d)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (Date | null)[][] = [];
  for (let r = 0; r < cells.length / 7; r++) {
    rows.push(cells.slice(r * 7, r * 7 + 7));
  }
  return rows;
}

export function formatDayKey(d: Date): string {
  return startOfDay(d).toISOString().slice(0, 10);
}
