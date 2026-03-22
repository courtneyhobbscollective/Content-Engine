"use server";

import { redirect } from "next/navigation";
import { signInWithEmailPassword } from "@/lib/auth";

function getString(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

export async function loginAction(formData: FormData) {
  const email = getString(formData, "email").trim();
  const password = getString(formData, "password");

  if (!email || !email.includes("@")) {
    redirect(`/login?error=auth&reason=${encodeURIComponent("Please enter a valid email address.")}`);
  }
  if (!password || password.length < 8) {
    redirect(`/login?error=auth&reason=${encodeURIComponent("Password must be at least 8 characters.")}`);
  }

  const result = await signInWithEmailPassword({ email, password });
  if ("error" in result) {
    redirect(`/login?error=auth&reason=${encodeURIComponent(result.error)}`);
  }

  redirect("/app/dashboard");
}

