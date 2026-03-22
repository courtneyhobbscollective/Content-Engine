"use server";

import { upsertBrandPack } from "@/lib/workspace";

export async function saveBrandPack(workspaceId: string, json: object) {
  try {
    await upsertBrandPack(workspaceId, json);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to save" };
  }
}
