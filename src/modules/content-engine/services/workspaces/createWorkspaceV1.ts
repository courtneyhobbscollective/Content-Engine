import type { WorkspaceCreateV1Input } from "@/modules/content-engine/schemas/workspace-create";
import { WorkspaceCreateV1Schema } from "@/modules/content-engine/schemas/workspace-create";
import { createWorkspaceV1 } from "@/modules/content-engine/data/repositories/workspaces";
import { getUser } from "@/lib/auth";

export async function createWorkspaceWithOwnershipV1(args: WorkspaceCreateV1Input): Promise<{ workspaceId: string }> {
  const user = await getUser();
  if (!user) throw new Error("Not authenticated");

  const validated = WorkspaceCreateV1Schema.parse(args);
  return createWorkspaceV1({ userId: user.id, name: validated.name });
}

