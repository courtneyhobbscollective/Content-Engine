import type { StrategyV1 } from "@/modules/content-engine/schemas/strategy";
import type { ReactNode } from "react";

function Section(props: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-charcoal/10 bg-white p-4">
      <h2 className="text-sm font-semibold text-charcoal">{props.title}</h2>
      <div className="mt-2 text-sm text-charcoal/80 space-y-2">{props.children}</div>
    </section>
  );
}

export function StrategyView(props: { strategy: StrategyV1 }) {
  const s = props.strategy;

  return (
    <div className="space-y-4">
      <Section title="Positioning summary">
        <p className="whitespace-pre-wrap">{s.brand_positioning_summary}</p>
      </Section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section title="Business goals">
          <ul className="list-disc pl-5 space-y-1">
            {s.business_goals.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </Section>
        <Section title="Marketing goals">
          <ul className="list-disc pl-5 space-y-1">
            {s.marketing_goals.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Target audiences">
        <div className="space-y-3">
          {s.target_audiences.map((a) => (
            <div key={a.segment} className="rounded-lg border border-charcoal/10 p-3 bg-white/60">
              <p className="font-medium text-charcoal">{a.segment}</p>
              {a.role ? <p className="text-sm text-charcoal/70">Role: {a.role}</p> : null}
              {a.context ? <p className="text-sm text-charcoal/70">Context: {a.context}</p> : null}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Content objectives">
        <ul className="space-y-2">
          {s.content_objectives.map((o) => (
            <li key={o.objective} className="rounded-lg border border-charcoal/10 p-3 bg-white/60">
              <p className="font-medium text-charcoal">{o.objective}</p>
              {o.success_metric ? (
                <p className="text-sm text-charcoal/70">Success metric: {o.success_metric}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section title="Platform priorities">
          <div className="space-y-2">
            {s.platform_priorities.map((p) => (
              <div key={`${p.platform}-${p.priority}`} className="rounded-lg border border-charcoal/10 p-3">
                <p className="font-medium text-charcoal">
                  {p.platform} (priority {p.priority})
                </p>
                {p.rationale ? <p className="text-sm text-charcoal/70">{p.rationale}</p> : null}
              </div>
            ))}
          </div>
        </Section>
        <Section title="Posting rhythm">
          <div className="space-y-2">
            <p className="text-sm text-charcoal/80">
              Cadence: <span className="font-medium text-charcoal">{s.posting_rhythm.cadence_per_week}</span> posts per
              week
            </p>
            {s.posting_rhythm.distribution_notes ? (
              <p className="text-sm text-charcoal/70">{s.posting_rhythm.distribution_notes}</p>
            ) : null}
            {s.posting_rhythm.rhythm_by_funnel?.length ? (
              <div className="space-y-2">
                <p className="font-medium text-charcoal">By funnel stage</p>
                <ul className="list-disc pl-5 text-sm text-charcoal/70 space-y-1">
                  {s.posting_rhythm.rhythm_by_funnel.map((r) => (
                    <li key={r.funnel_stage}>
                      {r.funnel_stage}: {r.posts_per_week}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Section>
      </div>

      <Section title="Content pillars">
        <div className="space-y-3">
          {s.content_pillars.map((p) => (
            <div key={`${p.platform}-${p.title}`} className="rounded-lg border border-charcoal/10 p-3 bg-white/60">
              <p className="font-medium text-charcoal">{p.title}</p>
              <p className="text-sm text-charcoal/70">{p.description}</p>
              <p className="text-xs text-charcoal/60 mt-2">
                Platform: {p.platform} · Funnel: {p.funnel_stage}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section title="Messaging angles">
          <div className="space-y-3">
            {s.messaging_angles.map((m) => (
              <div key={m.angle} className="rounded-lg border border-charcoal/10 p-3 bg-white/60">
                <p className="font-medium text-charcoal">{m.angle}</p>
                <p className="text-sm text-charcoal/70">{m.narrative}</p>
                {m.proof_points?.length ? (
                  <ul className="list-disc pl-5 text-sm text-charcoal/70 mt-2 space-y-1">
                    {m.proof_points.map((pp) => (
                      <li key={pp}>{pp}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </Section>
        <Section title="Tone guidelines">
          <div className="space-y-3">
            <p className="text-sm text-charcoal/70">
              Adjectives: <span className="font-medium text-charcoal">{s.tone_guidelines.adjectives.join(", ")}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="font-medium text-charcoal">Dos</p>
                <ul className="list-disc pl-5 text-sm text-charcoal/70 mt-1 space-y-1">
                  {s.tone_guidelines.dos.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-charcoal">Donts</p>
                <ul className="list-disc pl-5 text-sm text-charcoal/70 mt-1 space-y-1">
                  {s.tone_guidelines.donts.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
            {s.tone_guidelines.banned_phrases?.length ? (
              <div>
                <p className="font-medium text-charcoal">Banned phrases</p>
                <ul className="list-disc pl-5 text-sm text-charcoal/70 mt-1 space-y-1">
                  {s.tone_guidelines.banned_phrases.map((bp) => (
                    <li key={bp}>{bp}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Section>
      </div>

      <Section title="Recommended formats & CTAs">
        <div className="space-y-4">
          <div>
            <p className="font-medium text-charcoal">Recommended formats</p>
            <div className="mt-2 space-y-2">
              {s.recommended_formats.map((f) => (
                <div key={`${f.platform}-${f.format}-${f.when_to_use ?? ""}`} className="rounded-lg border border-charcoal/10 p-3">
                  <p className="font-medium text-charcoal">
                    {f.platform} · {f.format}
                  </p>
                  {f.when_to_use ? <p className="text-sm text-charcoal/70">{f.when_to_use}</p> : null}
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="font-medium text-charcoal">Calls to action</p>
            <ul className="list-disc pl-5 text-sm text-charcoal/70 mt-2 space-y-1">
              {s.calls_to_action.map((c) => (
                <li key={c.cta}>
                  {c.cta}
                  {c.funnel_stage ? ` (stage: ${c.funnel_stage})` : ""}
                  {c.platform ? ` (platform: ${c.platform})` : ""}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {s.notes_or_watchouts.length ? (
        <Section title="Notes & watchouts">
          <ul className="list-disc pl-5 space-y-1 text-sm text-charcoal/70">
            {s.notes_or_watchouts.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}

