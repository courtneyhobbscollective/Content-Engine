"use server";

import { redirect } from "next/navigation";
import { signUpWithEmailPassword } from "@/lib/auth";

function getString(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

export async function signupAction(formData: FormData) {
  const email = getString(formData, "email").trim();
  const password = getString(formData, "password");

  if (!email || !email.includes("@")) {
    redirect(`/signup?error=auth&reason=${encodeURIComponent("Please enter a valid email address.")}`);
  }
  if (!password || password.length < 8) {
    redirect(`/signup?error=auth&reason=${encodeURIComponent("Password must be at least 8 characters.")}`);
  }

  const result = await signUpWithEmailPassword({ email, password });
  if ("error" in result) {
    redirect(`/signup?error=auth&reason=${encodeURIComponent(result.error)}`);
  }

  // In dev we auto-confirm and sign in immediately; in prod confirmation may be required.
  if (result.sessionCreated) redirect("/app/dashboard");
  redirect("/login?error=auth&reason=" + encodeURIComponent("If confirmation is enabled, check your email and then sign in."));
}

