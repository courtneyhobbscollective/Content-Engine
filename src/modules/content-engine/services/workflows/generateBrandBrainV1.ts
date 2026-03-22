import { BrandIntakeV1Schema, type BrandIntakeV1 } from "@/modules/content-engine/schemas/brand-intake";
import { synthesizeBrandBrainV1 } from "@/modules/content-engine/workflows/brand-brain/synthV1";
import { getBrandById, listBrandSources } from "@/modules/content-engine/data/repositories/brands";
import { listBrandDocumentsWithExtractedText } from "@/modules/content-engine/data/repositories/brandDocuments";
import { crawlUrlTextV1 } from "@/modules/content-engine/services/crawling/crawlUrlTextV1";
import { upsertCrawledSourceDocument } from "@/modules/content-engine/data/repositories/brandDocuments";
import { createAiRun, markAiRunRunning, updateAiRunStatus } from "@/modules/content-engine/data/repositories/aiRuns";
import { deactivateActiveBrandBrains, insertBrandBrain } from "@/modules/content-engine/data/repositories/brandBrains";
import type { BrandBrainV1 } from "@/modules/content-engine/schemas/brand-brain";

export async function generateBrandBrainV1(args: { workspaceId: string; brandId: string }) {
  const brand = await getBrandById({ workspaceId: args.workspaceId, brandId: args.brandId });
  if (!brand) throw new Error("Brand not found");

  const sourcesRows = await listBrandSources({ brandId: args.brandId });
  // Best-effort: crawl the URLs the user entered so the model can use the
  // actual on-page copy (tone, positioning, etc).
  for (const s of sourcesRows) {
    if (!s.url) continue;
    // Social profile pages often block bots; keep the crawl timeout shorter.
    const timeoutMs = s.type === "website" ? 15_000 : 8_000;
    const maxChars = s.type === "website" ? 20_000 : 12_000;
    const crawled = await crawlUrlTextV1({ url: s.url, timeoutMs, maxChars });
    if (!crawled.text) continue;

    await upsertCrawledSourceDocument({
      brandId: args.brandId,
      sourceId: s.id,
      url: s.url,
      label: s.label ?? null,
      extractedTitle: crawled.title ?? undefined,
      extractedText: crawled.text,
    });
  }

  const docsRows = await listBrandDocumentsWithExtractedText({ brandId: args.brandId });

  const sources = sourcesRows.map((s) => ({
    type: s.type,
    label: s.label ?? undefined,
    url: s.url,
  }));

  const extractedDocs = docsRows.map((d) => ({
    filename: d.original_filename ?? null,
    text: d.extracted_text ?? null,
  }));

  const intakeJson = brand.intake_json ?? {};
  const intake: BrandIntakeV1 = BrandIntakeV1Schema.parse(intakeJson);

  const workflowKey = "brand_brain.synth_v1";
  const workflowVersion = 1;

  const aiRun = await createAiRun({
    workspaceId: args.workspaceId,
    brandId: args.brandId,
    workflowKey,
    inputJson: {
      brandName: brand.name,
      intakeJson: intake,
      sources,
      extractedDocs,
    },
    model: "gpt-4.1-mini",
  });

  try {
    await markAiRunRunning({ aiRunId: aiRun.id });

    const brain: BrandBrainV1 = await synthesizeBrandBrainV1({
      brandName: brand.name,
      intakeJson: intake,
      sources,
      extractedDocs,
    });

    // Store as the active record.
    await deactivateActiveBrandBrains({ brandId: args.brandId });
    const { id: brandBrainId } = await insertBrandBrain({
      brandId: args.brandId,
      aiRunId: aiRun.id,
      workflowKey,
      workflowVersion,
      brain,
    });

    await updateAiRunStatus({
      aiRunId: aiRun.id,
      status: "succeeded",
      outputJson: brain,
    });

    return { aiRunId: aiRun.id, brandBrainId };
  } catch (err) {
    await updateAiRunStatus({
      aiRunId: aiRun.id,
      status: "failed",
      errorJson: { message: err instanceof Error ? err.message : String(err) },
    });
    throw err;
  }
}

