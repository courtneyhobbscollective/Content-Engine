import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPostsForWorkspace } from "@/lib/posts";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function POST() {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) {
    return NextResponse.json({ error: "No workspace" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  if (!resend || !process.env.DIGEST_FROM_EMAIL) {
    return NextResponse.json(
      { error: "Email not configured. Set RESEND_API_KEY and DIGEST_FROM_EMAIL." },
      { status: 503 }
    );
  }

  const posts = await getPostsForWorkspace(workspaceId);
  const approved = posts.filter((p) => p.status === "approved");
  const pending = posts.filter((p) => p.status === "pending");
  const rejected = posts.filter((p) => p.status === "rejected");

  const body = `
Collective Content Engine — Digest

Approved: ${approved.length}
Pending: ${pending.length}
Rejected: ${rejected.length}

--- Approved posts ---
${approved
  .map(
    (p) =>
      `[${p.platform}] ${p.asset_type}\n${(p.edited_caption ?? p.caption).slice(0, 200)}...`
  )
  .join("\n\n")}

--- Pending posts ---
${pending
  .map(
    (p) =>
      `[${p.platform}] ${p.asset_type}\n${(p.edited_caption ?? p.caption).slice(0, 200)}...`
  )
  .join("\n\n")}
`.trim();

  const { error } = await resend.emails.send({
    from: process.env.DIGEST_FROM_EMAIL,
    to: user.email,
    subject: "Collective Content Engine — Digest",
    text: body,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
