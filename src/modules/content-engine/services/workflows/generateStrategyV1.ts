import { BrandIntakeV1Schema, type BrandIntakeV1 } from "@/modules/content-engine/schemas/brand-intake";
import type { StrategyV1 } from "@/modules/content-engine/schemas/strategy";
import { BrandBrainV1Schema } from "@/modules/content-engine/schemas/brand-brain";
import { generateStrategyV1 } from "@/modules/content-engine/workflows/strategy/generateV1";
import { getBrandById, listBrandSources } from "@/modules/content-engine/data/repositories/brands";
import { listBrandDocumentsWithExtractedText } from "@/modules/content-engine/data/repositories/brandDocuments";
import { getActiveBrandBrain } from "@/modules/content-engine/data/repositories/brandBrains";
import { createAiRun, markAiRunRunning, updateAiRunStatus } from "@/modules/content-engine/data/repositories/aiRuns";
import { deactivateActiveStrategies, getNextStrategyVersion, insertStrategy } from "@/modules/content-engine/data/repositories/strategies";
import { archiveActivePillars, insertContentPillarsFromStrategy } from "@/modules/content-engine/data/repositories/contentPillars";

export async function generateStrategyFromActiveBrandBrainV1(args: {
  workspaceId: string;
  brandId: string;
}) {
  const brand = await getBrandById({ workspaceId: args.workspaceId, brandId: args.brandId });
  if (!brand) throw new Error("Brand not found");

  const activeBrainRow = await getActiveBrandBrain({ brandId: args.brandId });
  if (!activeBrainRow) throw new Error("Active Brand Brain is required before generating Strategy");

  // Parse Brand Brain using its own schema (ensures no drift).
  const brainParsed = BrandBrainV1Schema.parse(activeBrainRow.json);

  const intakeJson = brand.intake_json ?? {};
  const intake: BrandIntakeV1 = BrandIntakeV1Schema.parse(intakeJson);

  const sourcesRows = await listBrandSources({ brandId: args.brandId });
  const sources = sourcesRows.map((s) => ({
    type: s.type,
    label: s.label ?? undefined,
    url: s.url,
  }));

  const docsRows = await listBrandDocumentsWithExtractedText({ brandId: args.brandId });
  const extractedDocs = docsRows.map((d) => ({
    filename: d.original_filename ?? null,
    text: d.extracted_text ?? null,
  }));

  const workflowKey = "strategy.generate_v1";
  const workflowVersion = 1;
  const nextStrategyVersion = await getNextStrategyVersion({
    brandId: args.brandId,
    workflowKey,
  });

  const aiRun = await createAiRun({
    workspaceId: args.workspaceId,
    brandId: args.brandId,
    workflowKey,
    inputJson: {
      brandName: brand.name,
      brandBrain: brainParsed,
      intake,
      sources,
      extractedDocs: extractedDocs.map((d) => ({
        filename: d.filename ?? null,
        text_preview: (d.text ?? "").slice(0, 2500) || null,
      })),
    },
    model: "gpt-4.1-mini",
  });

  try {
    await markAiRunRunning({ aiRunId: aiRun.id });

    const strategy: StrategyV1 = await generateStrategyV1({
      brandName: brand.name,
      brandBrain: brainParsed,
      intakeJson: intake,
      sources,
      extractedDocs,
    });

    // Deactivate previous active strategies, then insert new active one.
    await deactivateActiveStrategies({ brandId: args.brandId });

    const primaryPlatform = strategy.platform_priorities[0]?.platform ?? "all";
    const primaryGoal = strategy.business_goals[0];
    const postsPerWeek = strategy.posting_rhythm.cadence_per_week;

    await insertStrategy({
      brandId: args.brandId,
      aiRunId: aiRun.id,
      workflowKey,
      workflowVersion,
      version: nextStrategyVersion,
      strategy,
      metadata: {
        primaryGoal,
        primaryPlatform,
        postsPerWeek,
      },
    });

    // Store pillars as structured queryable rows for downstream steps.
    await archiveActivePillars({ brandId: args.brandId, workflowKey });
    await insertContentPillarsFromStrategy({
      brandId: args.brandId,
      aiRunId: aiRun.id,
      workflowKey,
      workflowVersion,
      pillars: strategy.content_pillars,
    });

    await updateAiRunStatus({
      aiRunId: aiRun.id,
      status: "succeeded",
      outputJson: strategy,
    });

    return { aiRunId: aiRun.id, strategyVersion: nextStrategyVersion };
  } catch (err) {
    await updateAiRunStatus({
      aiRunId: aiRun.id,
      status: "failed",
      errorJson: { message: err instanceof Error ? err.message : String(err) },
    });
    throw err;
  }
}

