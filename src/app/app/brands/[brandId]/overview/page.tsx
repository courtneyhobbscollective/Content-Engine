import Link from "next/link";
import { getActiveBrandBrain } from "@/modules/content-engine/data/repositories/brandBrains";
import { getActiveStrategy } from "@/modules/content-engine/data/repositories/strategies";
import { listActiveIdeasForStrategyAndPeriod } from "@/modules/content-engine/data/repositories/contentIdeas";
import { BrandBrainV1Schema } from "@/modules/content-engine/schemas/brand-brain";
import { StrategyV1Schema } from "@/modules/content-engine/schemas/strategy";
import { resolveBrandForUser } from "@/lib/brand-route";

export default async function BrandOverviewPage(props: { params: { brandId: string } }) {
  const brandId = props.params.brandId;
  const res = await resolveBrandForUser(brandId);
  if (!res.ok) return null;

  const [activeBrainRow, activeStrategyRow] = await Promise.all([
    getActiveBrandBrain({ brandId }),
    getActiveStrategy({ brandId }),
  ]);

  const brainParsed = activeBrainRow ? BrandBrainV1Schema.safeParse(activeBrainRow.json) : null;
  const hasBrain = Boolean(brainParsed?.success);

  const strategyParsed = activeStrategyRow ? StrategyV1Schema.safeParse(activeStrategyRow.json) : null;
  const hasStrategy = Boolean(strategyParsed?.success);

  const planningPeriodLabel = new Date().toLocaleString("en-GB", { month: "long", year: "numeric" });

  const activeIdeas =
    activeStrategyRow && hasStrategy
      ? await listActiveIdeasForStrategyAndPeriod({
          brandId,
          strategyId: activeStrategyRow.id,
          planningPeriodType: "month",
          planningPeriodLabel,
          workflowKey: "ideas.generate_v1",
        })
      : [];

  const hasIdeas = activeIdeas.length > 0;
  const progressCount = [true, hasBrain, hasStrategy, hasIdeas].filter(Boolean).length;
  const progressPercent = Math.round((progressCount / 4) * 100);
  const base = `/app/brands/${brandId}`;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-charcoal">Overview</h2>
        <p className="text-sm text-charcoal/70 mt-1 max-w-2xl">
          Use the tabs above or the steps below. Each step opens on its own page so you can focus on one thing at a
          time.
        </p>
      </div>

      <section className="rounded-xl border border-charcoal/10 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-charcoal">Setup progress</h3>
          <span className="text-xs font-semibold text-charcoal/70">{progressCount}/4 complete</span>
        </div>
        <div className="h-2 rounded-full bg-charcoal/10 overflow-hidden">
          <div className="h-full bg-brass" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <p className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-emerald-900">1. Brand setup</p>
          <p
            className={`rounded border px-2 py-1 ${hasBrain ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-charcoal/15 bg-charcoal/[0.02] text-charcoal/60"}`}
          >
            2. Brand Brain
          </p>
          <p
            className={`rounded border px-2 py-1 ${hasStrategy ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-charcoal/15 bg-charcoal/[0.02] text-charcoal/60"}`}
          >
            3. Strategy
          </p>
          <p
            className={`rounded border px-2 py-1 ${hasIdeas ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-charcoal/15 bg-charcoal/[0.02] text-charcoal/60"}`}
          >
            4. Ideas
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-charcoal">Workflow</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowCard
            href={`${base}/brain`}
            title="Brand Brain"
            description="Synthesize intake, sources, and documents into a structured brain."
            complete={hasBrain}
          />
          <WorkflowCard
            href={`${base}/strategy`}
            title="Strategy"
            description="Turn the Brand Brain into pillars and planning for content."
            complete={hasStrategy}
          />
          <WorkflowCard
            href={`${base}/ideas`}
            title="Content ideas"
            description={`Generate ideas for a month (e.g. ${planningPeriodLabel}).`}
            complete={hasIdeas}
          />
          <WorkflowCard
            href={`${base}/context`}
            title="Brand context"
            description="Review sources, uploaded docs, and saved intake."
            complete
          />
        </div>
      </section>
    </div>
  );
}

function WorkflowCard(props: {
  href: string;
  title: string;
  description: string;
  complete: boolean;
}) {
  const { href, title, description, complete } = props;
  const cls = complete
    ? "block rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 hover:border-emerald-300 transition-colors"
    : "block rounded-xl border-2 border-brass/50 bg-brass/5 p-4 hover:border-brass transition-colors shadow-sm";

  return (
    <Link href={href} className={cls}>
      <p className="text-sm font-semibold text-charcoal flex items-center gap-2">
        {title}
        {complete ? <span className="text-emerald-700 text-xs font-bold">Done</span> : null}
      </p>
      <p className="text-sm text-charcoal/70 mt-1">{description}</p>
    </Link>
  );
}
