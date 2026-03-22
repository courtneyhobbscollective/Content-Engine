import { IdeasWizard } from "@/components/ideas/IdeasWizard";
import { StrategyV1Schema } from "@/modules/content-engine/schemas/strategy";
import { getActiveStrategy } from "@/modules/content-engine/data/repositories/strategies";
import { listActiveIdeasForStrategyAndPeriod } from "@/modules/content-engine/data/repositories/contentIdeas";
import { resolveBrandForUser } from "@/lib/brand-route";

export default async function BrandIdeasPage(props: {
  params: { brandId: string };
  searchParams?: { period?: string; error?: string; celebrate?: string };
}) {
  const brandId = props.params.brandId;
  const res = await resolveBrandForUser(brandId);
  if (!res.ok) return null;

  const planningPeriodLabel =
    props.searchParams?.period?.toString().trim() ||
    new Date().toLocaleString("en-GB", { month: "long", year: "numeric" });

  const activeStrategyRow = await getActiveStrategy({ brandId });
  const strategyParsed = activeStrategyRow ? StrategyV1Schema.safeParse(activeStrategyRow.json) : null;
  const hasValidStrategy = Boolean(strategyParsed?.success);

  const activeIdeas =
    activeStrategyRow && hasValidStrategy
      ? await listActiveIdeasForStrategyAndPeriod({
          brandId,
          strategyId: activeStrategyRow.id,
          planningPeriodType: "month",
          planningPeriodLabel,
          workflowKey: "ideas.generate_v1",
        })
      : [];

  const actionError = props.searchParams?.error?.toString().trim() || "";
  const entryCelebrate = props.searchParams?.celebrate === "1";

  return (
    <IdeasWizard
      brandId={brandId}
      brandName={res.brand.name}
      planningPeriodLabel={planningPeriodLabel}
      hasValidStrategy={hasValidStrategy}
      initialIdeas={activeIdeas}
      actionError={actionError}
      entryCelebrate={entryCelebrate}
    />
  );
}
