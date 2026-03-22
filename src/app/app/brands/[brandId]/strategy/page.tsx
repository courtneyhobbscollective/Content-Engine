import { StrategyWizard } from "@/components/strategy/StrategyWizard";
import { BrandBrainV1Schema } from "@/modules/content-engine/schemas/brand-brain";
import { StrategyV1Schema } from "@/modules/content-engine/schemas/strategy";
import { getActiveBrandBrain } from "@/modules/content-engine/data/repositories/brandBrains";
import { getActiveStrategy } from "@/modules/content-engine/data/repositories/strategies";
import { resolveBrandForUser } from "@/lib/brand-route";

export default async function BrandStrategyPage(props: {
  params: { brandId: string };
  searchParams?: { error?: string; celebrate?: string };
}) {
  const brandId = props.params.brandId;
  const res = await resolveBrandForUser(brandId);
  if (!res.ok) return null;

  const [activeBrainRow, activeStrategyRow] = await Promise.all([
    getActiveBrandBrain({ brandId }),
    getActiveStrategy({ brandId }),
  ]);

  const brainParsed = activeBrainRow ? BrandBrainV1Schema.safeParse(activeBrainRow.json) : null;
  const activeBrain = brainParsed?.success ? brainParsed.data : null;

  const strategyParsed = activeStrategyRow ? StrategyV1Schema.safeParse(activeStrategyRow.json) : null;
  const activeStrategy = strategyParsed?.success ? strategyParsed.data : null;

  const actionError = props.searchParams?.error?.toString().trim() || "";
  const entryCelebrate = props.searchParams?.celebrate === "1";
  const schemaWarning =
    activeStrategyRow && strategyParsed && !strategyParsed.success
      ? "Saved Strategy data no longer matches the expected shape. Click Regenerate below to refresh."
      : "";

  return (
    <StrategyWizard
      brandId={brandId}
      brandName={res.brand.name}
      initialBrain={activeBrain}
      initialStrategy={activeStrategy}
      actionError={actionError}
      schemaWarning={schemaWarning}
      entryCelebrate={entryCelebrate}
    />
  );
}
