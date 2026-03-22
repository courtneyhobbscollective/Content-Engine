"use server";

import { cookies } from "next/headers";
import { getWorkspaces } from "@/lib/workspace";

const WORKSPACE_COOKIE = "cc_workspace_id";

export async function getSelectedWorkspaceId(): Promise<string | null> {
  const c = await cookies();
  const fromCookie = c.get(WORKSPACE_COOKIE)?.value ?? null;
  if (fromCookie) return fromCookie;

  // If no cookie is set (fresh session), fall back to the first workspace so the app still works.
  const workspaces = await getWorkspaces();
  return workspaces[0]?.id ?? null;
}

export async function setWorkspaceCookie(workspaceId: string) {
  const c = await cookies();
  c.set(WORKSPACE_COOKIE, workspaceId, { path: "/", maxAge: 60 * 60 * 24 * 365 });
}
