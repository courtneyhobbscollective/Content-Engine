import { BrandBrainWizard } from "@/components/brand-brain/BrandBrainWizard";
import { BrandBrainV1Schema } from "@/modules/content-engine/schemas/brand-brain";
import { getActiveBrandBrain } from "@/modules/content-engine/data/repositories/brandBrains";
import { resolveBrandForUser } from "@/lib/brand-route";

export default async function BrandBrainPage(props: {
  params: { brandId: string };
  searchParams?: { error?: string; celebrate?: string };
}) {
  const brandId = props.params.brandId;
  const res = await resolveBrandForUser(brandId);
  if (!res.ok) return null;

  const activeBrainRow = await getActiveBrandBrain({ brandId });
  const brainParsed = activeBrainRow ? BrandBrainV1Schema.safeParse(activeBrainRow.json) : null;
  const activeBrain = brainParsed?.success ? brainParsed.data : null;

  const actionError = props.searchParams?.error?.toString().trim() || "";
  const entryCelebrate = props.searchParams?.celebrate === "1";
  const schemaWarning =
    activeBrainRow && brainParsed && !brainParsed.success
      ? "Saved Brand Brain data no longer matches the expected shape. Regenerate from the wizard to refresh."
      : "";

  return (
    <BrandBrainWizard
      brandId={brandId}
      brandName={res.brand.name}
      initialBrain={activeBrain}
      actionError={actionError}
      schemaWarning={schemaWarning}
      entryCelebrate={entryCelebrate}
    />
  );
}
