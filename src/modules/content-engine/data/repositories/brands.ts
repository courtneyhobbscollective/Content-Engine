import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { BrandCreateV1DbInput } from "@/modules/content-engine/schemas/brand-create";

export async function createBrandAndReturnId(args: {
  workspaceId: string;
  input: BrandCreateV1DbInput;
}) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brands")
    .insert({
      workspace_id: args.workspaceId,
      name: args.input.name,
      industry: args.input.industry,
      country: args.input.country,
      timezone: args.input.timezone,
      primary_language: args.input.primary_language,
      intake_json: args.input.intake_json,
      // created_by is optional in schema; set later if you want stronger auditing
    })
    .select("id")
    .single();

  return data?.id as string | undefined;
}

const brandRowSelect =
  "id, workspace_id, name, industry, country, timezone, primary_language, intake_json, created_at" as const;

export async function getBrandById(args: { workspaceId: string; brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brands")
    .select(brandRowSelect)
    .eq("id", args.brandId)
    .eq("workspace_id", args.workspaceId)
    .maybeSingle();
  return data;
}

/** Brand by id only; RLS limits to workspaces the user can access. */
export async function getBrandByIdAccessible(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.from("brands").select(brandRowSelect).eq("id", args.brandId).maybeSingle();
  return data;
}

export async function listBrandsForWorkspace(args: { workspaceId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brands")
    .select("id, name, industry, country, created_at")
    .eq("workspace_id", args.workspaceId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

/** Deletes the brand and cascades to sources, brains, strategies, ideas, etc. Scoped to workspace. */
export async function deleteBrandForWorkspace(args: { workspaceId: string; brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("brands")
    .delete()
    .eq("id", args.brandId)
    .eq("workspace_id", args.workspaceId);
  if (error) throw error;
}

export async function listBrandSources(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brand_sources")
    .select("id, type, label, url, created_at")
    .eq("brand_id", args.brandId)
    .order("created_at", { ascending: true });
  return data ?? [];
}

export async function insertBrandSources(args: {
  brandId: string;
  website: string;
  socials: { label?: string; url: string }[];
}) {
  const supabase = await createServerSupabaseClient();

  // Keep duplicates out for MVP by first deleting existing sources for this brand.
  await supabase.from("brand_sources").delete().eq("brand_id", args.brandId);

  const rows = [
    { brand_id: args.brandId, type: "website" as const, label: "Website", url: args.website },
    ...args.socials.map((s) => ({
      brand_id: args.brandId,
      type: "social" as const,
      label: s.label ?? null,
      url: s.url,
    })),
  ];

  const { error } = await supabase.from("brand_sources").insert(rows);
  if (error) throw error;
}

