"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type AuthError = { error: string };

type AuthSuccess = { success: true; sessionCreated: boolean };

export async function signInWithMagicLink(formData: FormData) {
  const email = formData.get("email") as string;
  if (!email?.trim()) return { error: "Email required" };
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/callback?next=/app`,
    },
  });
  if (error) return { error: error.message };
  return { success: true };
}

export async function signOut() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function getUser() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function signInWithEmailPassword(args: {
  email: string;
  password: string;
}): Promise<AuthSuccess | AuthError> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: args.email.trim(),
    password: args.password,
  });
  if (error) return { error: error.message };
  return { success: true, sessionCreated: true };
}

export async function signUpWithEmailPassword(args: {
  email: string;
  password: string;
}): Promise<AuthSuccess | AuthError> {
  // Development convenience: avoid email confirmation/OTP rate limits by auto-confirming user.
  // This is guarded by NODE_ENV !== 'production' to keep prod behaviour safe.
  if (process.env.NODE_ENV !== "production") {
    try {
      const { createServiceRoleClient } = await import("@/lib/supabase/server");
      const admin = await createServiceRoleClient();
      const { error } = await admin.auth.admin.createUser({
        email: args.email.trim(),
        password: args.password,
        email_confirm: true,
      });
      if (error) {
        // If user exists, fall back to sign-in.
        // Supabase returns structured errors; keep the message if we cannot recover.
        const signIn = await signInWithEmailPassword({ email: args.email, password: args.password });
        if ("error" in signIn) return { error: error.message };
        return signIn;
      }
      // If the user was created, sign them in to create the session cookie.
      const signIn = await signInWithEmailPassword({ email: args.email, password: args.password });
      if ("error" in signIn) return signIn;
      return signIn;
    } catch (e) {
      // If admin API is unavailable, fall back to normal signUp flow.
    }
  }

  const supabase = await createServerSupabaseClient();
  const emailRedirectTo = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/callback?next=/app`;

  const { error } = await supabase.auth.signUp({
    email: args.email.trim(),
    password: args.password,
    options: {
      emailRedirectTo,
    },
  });
  if (error) return { error: error.message };
  // If confirmation is required, Supabase won't create a session immediately.
  return { success: true, sessionCreated: false };
}
