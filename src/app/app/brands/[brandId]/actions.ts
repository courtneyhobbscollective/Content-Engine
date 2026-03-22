"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import { generateBrandBrainV1 } from "@/modules/content-engine/services/workflows/generateBrandBrainV1";
import { generateStrategyFromActiveBrandBrainV1 } from "@/modules/content-engine/services/workflows/generateStrategyV1";
import { generateIdeasFromActiveStrategyV1 } from "@/modules/content-engine/services/workflows/generateContentIdeasV1";
import { parseIdeasGenerationFromFormData } from "@/modules/content-engine/schemas/ideas-generation-params";

const BrandIdSchema = z.string().uuid();

export async function generateBrandBrainAction(formData: FormData) {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) redirect("/app/workspaces/new");

  const brandIdRaw = formData.get("brandId");
  const brandId = BrandIdSchema.parse(String(brandIdRaw));

  try {
    await generateBrandBrainV1({ workspaceId, brandId });
  } catch (e) {
    const anyErr = e as { digest?: string; message?: string };
    if (anyErr?.digest === "NEXT_REDIRECT" || anyErr?.message === "NEXT_REDIRECT") throw e;
    const message = e instanceof Error ? e.message : "Failed to generate Brand Brain";
    redirect(`/app/brands/${brandId}/brain?error=${encodeURIComponent(message)}`);
  }
  redirect(`/app/brands/${brandId}/brain?celebrate=1`);
}

export async function generateStrategyAction(formData: FormData) {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) redirect("/app/workspaces/new");

  const brandIdRaw = formData.get("brandId");
  const brandId = BrandIdSchema.parse(String(brandIdRaw));

  try {
    await generateStrategyFromActiveBrandBrainV1({ workspaceId, brandId });
  } catch (e) {
    const anyErr = e as { digest?: string; message?: string };
    if (anyErr?.digest === "NEXT_REDIRECT" || anyErr?.message === "NEXT_REDIRECT") throw e;
    const message = e instanceof Error ? e.message : "Failed to generate strategy";
    redirect(`/app/brands/${brandId}/strategy?error=${encodeURIComponent(message)}`);
  }
  redirect(`/app/brands/${brandId}/strategy?celebrate=1`);
}

export async function generateIdeasAction(formData: FormData) {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) redirect("/app/workspaces/new");

  const brandIdRaw = formData.get("brandId");
  const brandId = BrandIdSchema.parse(String(brandIdRaw));

  const planningPeriodTypeRaw = formData.get("planningPeriodType");
  const planningPeriodType = String(planningPeriodTypeRaw || "month") as "month" | "campaign";

  const planningPeriodLabelRaw = formData.get("planningPeriodLabel");
  const planningPeriodLabel = String(planningPeriodLabelRaw || "").trim();

  if (!planningPeriodLabel) {
    redirect(
      `/app/brands/${brandId}/ideas?error=${encodeURIComponent("Planning period label is required.")}`
    );
  }

  let generation;
  try {
    generation = parseIdeasGenerationFromFormData(formData);
  } catch {
    redirect(
      `/app/brands/${brandId}/ideas?error=${encodeURIComponent("Invalid ideas volume or format mix.")}`
    );
  }

  try {
    await generateIdeasFromActiveStrategyV1({
      workspaceId,
      brandId,
      planningPeriodType,
      planningPeriodLabel,
      generation,
    });
  } catch (e) {
    const anyErr = e as { digest?: string; message?: string };
    if (anyErr?.digest === "NEXT_REDIRECT" || anyErr?.message === "NEXT_REDIRECT") throw e;
    const message = e instanceof Error ? e.message : "Failed to generate ideas";
    redirect(
      `/app/brands/${brandId}/ideas?period=${encodeURIComponent(planningPeriodLabel)}&error=${encodeURIComponent(message)}`
    );
  }

  redirect(
    `/app/brands/${brandId}/ideas?period=${encodeURIComponent(planningPeriodLabel)}&celebrate=1`,
  );
}

