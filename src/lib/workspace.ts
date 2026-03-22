"use server";

import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getWorkspaces() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: members } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id);
  if (!members?.length) return [];
  const ids = members.map((m) => m.workspace_id);
  const { data: workspaces } = await supabase
    .from("workspaces")
    .select("id, name, created_at")
    .in("id", ids)
    .order("name");
  return workspaces ?? [];
}

export async function getActiveBrandPack(workspaceId: string) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brand_packs")
    .select("id, json, version")
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  return data;
}

export async function upsertBrandPack(workspaceId: string, json: object) {
  const supabase = await createServerSupabaseClient();
  await supabase.from("brand_packs").update({ is_active: false }).eq("workspace_id", workspaceId);
  const { data } = await supabase
    .from("brand_packs")
    .insert({ workspace_id: workspaceId, json, is_active: true, version: 1 })
    .select("id")
    .single();
  revalidatePath("/app/brand-pack");
  return data;
}

export async function getContentPlan(workspaceId: string) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("content_plans")
    .select("id, json")
    .eq("workspace_id", workspaceId)
    .single();
  return data;
}

export async function upsertContentPlan(workspaceId: string, json: object) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("content_plans")
    .upsert({ workspace_id: workspaceId, json }, { onConflict: "workspace_id" })
    .select("id")
    .single();
  revalidatePath("/app/content-plan");
  return data;
}
