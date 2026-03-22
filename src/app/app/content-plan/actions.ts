"use server";

import { upsertContentPlan } from "@/lib/workspace";
import type { ContentPlanConfig } from "@/types";

export async function saveContentPlan(workspaceId: string, json: ContentPlanConfig) {
  try {
    await upsertContentPlan(workspaceId, json);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to save" };
  }
}
