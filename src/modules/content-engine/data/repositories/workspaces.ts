import { createServiceRoleClient } from "@/lib/supabase/server";

export async function createWorkspaceV1(args: { userId: string; name: string }): Promise<{ workspaceId: string }> {
  const admin = await createServiceRoleClient();

  const { data: workspace, error } = await admin
    .from("workspaces")
    .insert({ name: args.name })
    .select("id")
    .single();
  if (error) throw error;

  const workspaceId = workspace.id as string;

  const { error: memberError } = await admin.from("workspace_members").insert({
    workspace_id: workspaceId,
    user_id: args.userId,
    role: "owner",
  });
  if (memberError) throw memberError;

  return { workspaceId };
}

