import type { BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";
import type { ReactNode } from "react";

function Section(props: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-charcoal/10 bg-white p-4">
      <h2 className="text-sm font-semibold text-charcoal">{props.title}</h2>
      <div className="mt-2 text-sm text-charcoal/80 space-y-2">{props.children}</div>
    </section>
  );
}

export function BrandBrainView(props: { brain: BrandBrainV1 }) {
  const b = props.brain;
  return (
    <div className="space-y-4">
      <Section title="Brand summary">
        <p className="whitespace-pre-wrap">{b.brand_summary}</p>
      </Section>

      <Section title="Positioning">
        <div className="space-y-1">
          <p>
            <span className="font-medium">Who we help:</span> {b.positioning.who_we_help}
          </p>
          <p>
            <span className="font-medium">What we do:</span> {b.positioning.what_we_do}
          </p>
          <p>
            <span className="font-medium">Why us:</span> {b.positioning.why_us}
          </p>
        </div>
      </Section>

      <Section title="Tone of voice">
        <div className="space-y-2">
          <p className="font-medium">Adjectives</p>
          <p className="text-charcoal/70">{b.tone_of_voice.adjectives.join(", ")}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <p className="font-medium">Dos</p>
              <ul className="mt-1 list-disc pl-5 text-charcoal/70 space-y-1">
                {b.tone_of_voice.dos.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-medium">Don’ts</p>
              <ul className="mt-1 list-disc pl-5 text-charcoal/70 space-y-1">
                {b.tone_of_voice.donts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>

          {b.tone_of_voice.banned_phrases.length > 0 ? (
            <div>
              <p className="font-medium">Banned phrases</p>
              <ul className="mt-1 list-disc pl-5 text-charcoal/70 space-y-1">
                {b.tone_of_voice.banned_phrases.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-charcoal/60">No banned phrases identified.</p>
          )}
        </div>
      </Section>

      <Section title="Audience">
        <p className="font-medium">Primary</p>
        <p className="text-charcoal/70">{b.audience.primary.join(", ")}</p>
        {b.audience.secondary?.length ? (
          <>
            <p className="font-medium">Secondary</p>
            <p className="text-charcoal/70">{b.audience.secondary.join(", ")}</p>
          </>
        ) : null}
      </Section>

      <Section title="Differentiators & taboo topics">
        <div className="space-y-3">
          <div>
            <p className="font-medium">Differentiators</p>
            <ul className="mt-1 list-disc pl-5 text-charcoal/70 space-y-1">
              {b.differentiators.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>

          {b.taboo_topics?.length ? (
            <div>
              <p className="font-medium">Taboo topics</p>
              <ul className="mt-1 list-disc pl-5 text-charcoal/70 space-y-1">
                {b.taboo_topics.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-charcoal/60">No taboo topics specified.</p>
          )}
        </div>
      </Section>
    </div>
  );
}

