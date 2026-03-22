import { z } from "zod";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import { getBrandById, getBrandByIdAccessible } from "@/modules/content-engine/data/repositories/brands";

export type ResolvedBrandRow = NonNullable<Awaited<ReturnType<typeof getBrandById>>>;

export type ResolveBrandResult =
  | { ok: true; brand: ResolvedBrandRow; workspaceId: string }
  | { ok: false; reason: "no_workspace" | "not_found" | "invalid_id" };

/**
 * Resolves the brand for the current user, including workspace switch when the brand
 * lives in another accessible workspace (same as brand detail pages).
 */
export async function resolveBrandForUser(brandId: string): Promise<ResolveBrandResult> {
  let workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) return { ok: false, reason: "no_workspace" };

  const uuidOk = z.string().uuid().safeParse(brandId).success;
  if (!uuidOk) return { ok: false, reason: "invalid_id" };

  let brand = await getBrandById({ workspaceId, brandId });

  if (!brand) {
    const accessible = await getBrandByIdAccessible({ brandId });
    if (accessible && accessible.workspace_id !== workspaceId) {
      workspaceId = accessible.workspace_id;
      brand = accessible;
    } else if (accessible && accessible.workspace_id === workspaceId) {
      brand = accessible;
    }
  }

  if (!brand) return { ok: false, reason: "not_found" };

  // Prefer the row's workspace (always set on `brands`) in case cookie workspace was updated above.
  const wid = brand.workspace_id;
  if (!wid) return { ok: false, reason: "not_found" };

  return { ok: true, brand, workspaceId: wid };
}
