"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import { deleteBrandForWorkspace, getBrandById } from "@/modules/content-engine/data/repositories/brands";

const BrandIdSchema = z.string().uuid();

export async function deleteBrandAction(formData: FormData) {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) redirect("/app/workspaces/new");

  const brandId = BrandIdSchema.parse(String(formData.get("brandId") ?? ""));

  const existing = await getBrandById({ workspaceId, brandId });
  if (!existing) {
    redirect(`/app/dashboard?error=${encodeURIComponent("Brand not found or you don't have access.")}`);
  }

  try {
    await deleteBrandForWorkspace({ workspaceId, brandId });
  } catch {
    redirect(`/app/dashboard?error=${encodeURIComponent("Could not delete this brand. Try again.")}`);
  }

  revalidatePath("/app/dashboard");
  revalidatePath("/app/brands");
  redirect("/app/dashboard");
}
