type Stage = {
  label: string;
  done?: boolean;
};

function chunkStages(stages: Stage[], maxPerRow = 4): Stage[][] {
  const rows: Stage[][] = [];
  for (let i = 0; i < stages.length; i += maxPerRow) {
    rows.push(stages.slice(i, i + maxPerRow));
  }

  // Avoid orphan row of a single milestone when possible.
  if (rows.length > 1) {
    const last = rows[rows.length - 1];
    const prev = rows[rows.length - 2];
    if (last.length === 1 && prev.length >= 3) {
      last.unshift(prev.pop() as Stage);
    }
  }

  return rows;
}

export function FlowStageChips(props: { stages: Stage[]; className?: string }) {
  const { stages, className = "" } = props;
  const rows = chunkStages(stages, 4);

  return (
    <div className={`w-full space-y-2 ${className}`} aria-label="Progress stages">
      {rows.map((row, rowIdx) => (
        <div
          key={`row-${rowIdx}`}
          className="flex flex-wrap items-center justify-center"
          role="list"
        >
          {row.map((s, idx) => (
            <div key={s.label} className="flex items-center" role="listitem">
              <span
                className={
                  s.done
                    ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-800"
                    : "inline-flex items-center rounded-full border border-charcoal/12 bg-charcoal/[0.03] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-charcoal/45"
                }
              >
                {s.done ? (
                  <svg
                    aria-hidden
                    viewBox="0 0 20 20"
                    className="h-3.5 w-3.5 text-emerald-700"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 10l4 4 8-8" />
                  </svg>
                ) : null}
                {s.label}
              </span>
              {idx < row.length - 1 ? (
                <span aria-hidden className="relative mx-2 w-8 sm:w-10 h-4 flex items-center">
                  <span className="block h-[2px] w-full rounded-full bg-charcoal/30" />
                  <span className="absolute left-1/2 -translate-x-1/2 bg-[#faf8f5] px-0.5">
                    <svg viewBox="0 0 20 20" className="h-3 w-3 text-charcoal/40" fill="currentColor">
                      <path d="M7.3 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 1 1-1.4-1.4L11.59 10 7.3 5.7a1 1 0 0 1 0-1.4Z" />
                    </svg>
                  </span>
                </span>
              ) : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
