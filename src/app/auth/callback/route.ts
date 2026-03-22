import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }

    const reason = encodeURIComponent(error?.message ?? "Auth callback failed");
    return NextResponse.redirect(`${origin}/login?error=auth&reason=${reason}`);
  }
  return NextResponse.redirect(`${origin}/login?error=auth&reason=${encodeURIComponent("Missing code")}`);
}
