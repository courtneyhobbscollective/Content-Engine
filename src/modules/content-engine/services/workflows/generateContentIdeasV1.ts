import { BrandIntakeV1Schema, type BrandIntakeV1 } from "@/modules/content-engine/schemas/brand-intake";
import { BrandBrainV1Schema, type BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";
import { StrategyV1Schema, type StrategyV1 } from "@/modules/content-engine/schemas/strategy";
import { ContentIdeaBatchOutputV1Schema, type ContentIdeaOutputV1 } from "@/modules/content-engine/schemas/content-idea";
import type { ContentIdeaOutputV1 as ContentIdeaOutputV1Type } from "@/modules/content-engine/schemas/content-idea";

import { generateIdeasV1 } from "@/modules/content-engine/workflows/ideas/generateV1";
import { getBrandById, listBrandSources } from "@/modules/content-engine/data/repositories/brands";
import { listBrandDocumentsWithExtractedText } from "@/modules/content-engine/data/repositories/brandDocuments";
import { getActiveBrandBrain } from "@/modules/content-engine/data/repositories/brandBrains";
import { getActiveStrategy } from "@/modules/content-engine/data/repositories/strategies";
import { getActivePillarsForBrand } from "@/modules/content-engine/data/repositories/pillars";
import { createAiRun, markAiRunRunning, updateAiRunStatus } from "@/modules/content-engine/data/repositories/aiRuns";
import { getNextIdeaBatchVersion, insertIdeaBatch, deactivateIdeaBatchesForSameStrategyAndPeriod } from "@/modules/content-engine/data/repositories/contentIdeaBatches";
import { archiveActiveIdeasForSameStrategyAndPeriod, insertContentIdeas } from "@/modules/content-engine/data/repositories/contentIdeas";
import type { IdeasGenerationParams } from "@/modules/content-engine/schemas/ideas-generation-params";

export async function generateIdeasFromActiveStrategyV1(args: {
  workspaceId: string;
  brandId: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  generation: IdeasGenerationParams;
}): Promise<{ batchId: string; version: number }> {
  const brand = await getBrandById({ workspaceId: args.workspaceId, brandId: args.brandId });
  if (!brand) throw new Error("Brand not found");

  const [activeBrainRow, activeStrategyRow, pillars] = await Promise.all([
    getActiveBrandBrain({ brandId: args.brandId }),
    getActiveStrategy({ brandId: args.brandId }),
    getActivePillarsForBrand({ brandId: args.brandId }),
  ]);

  if (!activeBrainRow) throw new Error("Active Brand Brain is required");
  if (!activeStrategyRow) throw new Error("Active Strategy is required");
  if (!pillars.length) throw new Error("At least one active content pillar is required");

  const brandBrain: BrandBrainV1 = BrandBrainV1Schema.parse(activeBrainRow.json);
  const strategy: StrategyV1 = StrategyV1Schema.parse(activeStrategyRow.json);

  const intakeJson = brand.intake_json ?? {};
  const intake: BrandIntakeV1 = BrandIntakeV1Schema.parse(intakeJson);

  const sourcesRows = await listBrandSources({ brandId: args.brandId });
  const sources = sourcesRows.map((s) => ({ type: s.type as "website" | "social", label: s.label ?? undefined, url: s.url }));

  const docsRows = await listBrandDocumentsWithExtractedText({ brandId: args.brandId });
  const extractedDocs = docsRows
    .filter((d) => d.extraction_status === "succeeded" && d.extracted_text)
    .slice(0, 8)
    .map((d) => ({ filename: d.original_filename ?? null, text: d.extracted_text ?? null }));

  const workflowKey = "ideas.generate_v1";
  const workflowVersion = 1;

  const aiRun = await createAiRun({
    workspaceId: args.workspaceId,
    brandId: args.brandId,
    workflowKey,
    inputJson: {
      brandName: brand.name,
      planning_period_type: args.planningPeriodType,
      planning_period_label: args.planningPeriodLabel,
      generation: args.generation,
      strategy,
      brandBrain,
      intake,
      sources,
      extractedDocs: extractedDocs.map((d) => ({ filename: d.filename, text: d.text })),
      pillars: pillars.map((p) => ({ title: p.title, platform: p.platform, funnel_stage: p.funnel_stage })),
    },
    model: "gpt-4.1-mini",
  });

  try {
    await markAiRunRunning({ aiRunId: aiRun.id });

    const pillarsForAi = pillars.map((p) => ({
      id: p.id,
      title: p.title,
      platform: p.platform as any,
      funnel_stage: p.funnel_stage as any,
    }));

    const aiOutput = await generateIdeasV1({
      brandName: brand.name,
      planningPeriodType: args.planningPeriodType,
      planningPeriodLabel: args.planningPeriodLabel,
      strategy,
      brandBrain,
      intakeJson: intake,
      sources,
      extractedDocs,
      pillars: pillarsForAi,
      generation: args.generation,
    });

    const validated = ContentIdeaBatchOutputV1Schema.parse(aiOutput);
    const ideas = validated.ideas;

    // Versioning: create a new batch; archive existing active ideas for same brand+strategy+period.
    const nextBatchVersion = await getNextIdeaBatchVersion({
      brandId: args.brandId,
      strategyId: activeStrategyRow.id,
      planningPeriodType: args.planningPeriodType,
      planningPeriodLabel: args.planningPeriodLabel,
      workflowKey,
    });

    await deactivateIdeaBatchesForSameStrategyAndPeriod({
      brandId: args.brandId,
      strategyId: activeStrategyRow.id,
      planningPeriodType: args.planningPeriodType,
      planningPeriodLabel: args.planningPeriodLabel,
      workflowKey,
    });

    await archiveActiveIdeasForSameStrategyAndPeriod({
      brandId: args.brandId,
      strategyId: activeStrategyRow.id,
      planningPeriodType: args.planningPeriodType,
      planningPeriodLabel: args.planningPeriodLabel,
      workflowKey,
    });

    const { batchId } = await insertIdeaBatch({
      brandId: args.brandId,
      strategyId: activeStrategyRow.id,
      workflowKey,
      workflowVersion,
      aiRunId: aiRun.id,
      planningPeriodType: args.planningPeriodType,
      planningPeriodLabel: args.planningPeriodLabel,
      version: nextBatchVersion,
      createdBy: null,
    });

    // Strict lineage: map pillar title -> pillar_id for idea insertion.
    const pillarsByTitle: Record<string, string> = {};
    for (const p of pillars) {
      pillarsByTitle[p.title] = p.id;
    }

    await insertContentIdeas({
      brandId: args.brandId,
      batchId,
      strategyId: activeStrategyRow.id,
      workflowKey,
      workflowVersion,
      planningPeriodType: args.planningPeriodType,
      planningPeriodLabel: args.planningPeriodLabel,
      pillarsByTitle,
      ideas,
    });

    await updateAiRunStatus({
      aiRunId: aiRun.id,
      status: "succeeded",
      outputJson: validated,
    });

    return { batchId, version: nextBatchVersion };
  } catch (err) {
    await updateAiRunStatus({
      aiRunId: aiRun.id,
      status: "failed",
      errorJson: { message: err instanceof Error ? err.message : String(err) },
    });
    throw err;
  }
}

