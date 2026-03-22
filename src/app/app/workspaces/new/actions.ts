"use server";

import { redirect } from "next/navigation";
import { setWorkspaceCookie } from "@/lib/cookies";
import { createWorkspaceWithOwnershipV1 } from "@/modules/content-engine/services/workspaces/createWorkspaceV1";

function getString(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

export async function createWorkspaceAction(formData: FormData) {
  const name = getString(formData, "name");
  const { workspaceId } = await createWorkspaceWithOwnershipV1({ name });
  await setWorkspaceCookie(workspaceId);
  redirect(`/app/brands/new`);
}

