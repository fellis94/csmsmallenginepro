"use server";

import { getAuth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

function bounce(path: string, error: { message?: string } | null | undefined, fallback: string): never {
  const message = error?.message || fallback;
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function signUpAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const name = String(formData.get("name") || "").trim() || email;
  if (!email || password.length < 8) bounce("/signup", null, "Use an email and a password of at least 8 characters.");
  const { error } = await getAuth().signUp.email({ email, password, name });
  if (error) bounce("/signup", error, "Could not create the account.");
  redirect("/today");
}

export async function signInAction(formData: FormData): Promise<void> {
  const { error } = await getAuth().signIn.email({
    email: String(formData.get("email") || "").trim(),
    password: String(formData.get("password") || ""),
  });
  if (error) bounce("/login", error, "Wrong email or password.");
  redirect("/today");
}

export async function requestResetAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") || "").trim();
  const redirectTo = String(formData.get("redirectTo") || "");
  if (!redirectTo.endsWith("/reset-password")) bounce("/forgot-password", null, "Could not send the reset email.");
  const { error } = await getAuth().requestPasswordReset({ email, redirectTo });
  if (error) bounce("/forgot-password", error, "Could not send the reset email.");
  redirect("/forgot-password?sent=1");
}

export async function resetPasswordAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") || "");
  const newPassword = String(formData.get("password") || "");
  if (!token || newPassword.length < 8) bounce("/reset-password", null, "The reset link is missing, or the new password is too short.");
  const { error } = await getAuth().resetPassword({ newPassword, token });
  if (error) bounce(`/reset-password?token=${encodeURIComponent(token)}`, error, "Could not reset the password.");
  redirect("/today");
}

export async function signOutAction(): Promise<void> {
  await getAuth().signOut();
  redirect("/");
}
