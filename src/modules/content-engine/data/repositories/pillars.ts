import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getActivePillarsForBrand(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("content_pillars")
    .select("id, title, description, platform, funnel_stage, ordering, status")
    .eq("brand_id", args.brandId)
    .eq("status", "active")
    .order("ordering", { ascending: true })
    .limit(30);

  return data ?? [];
}

