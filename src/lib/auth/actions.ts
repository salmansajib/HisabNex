"use server";

import type { AuthError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { KEEP_COOKIE } from "@/lib/supabase/cookies";
import { createClient } from "@/lib/supabase/server";
import { changePasswordSchema, forgotPasswordSchema, loginSchema, resetPasswordSchema } from "@/lib/validations/auth";
import { startSession } from "./session";
import { safeNext } from "./safe-next";
import { getCurrentUser, getResetEmail } from "./user";

export type AuthState = {
  /** Shown above the button. */
  error?: string;
  /** Echoed back so the form keeps what was typed (never the password). */
  values?: { email?: string; keep?: boolean };
};

const text = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

function explain(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don’t match.";
    case "email_not_confirmed":
      return "This account isn’t confirmed yet. Ask the owner to confirm it.";
    case "user_banned":
      return "This account no longer has access. Ask the owner if that’s a mistake.";
    case "same_password":
      return "Pick a password you aren’t using now.";
    case "weak_password":
      return "Pick a stronger password.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many tries. Wait a minute and try again.";
    default:
      return error.message || "Something went wrong. Try again.";
  }
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const values = { email: text(form, "email"), keep: form.get("keep") === "on" };
  const parsed = loginSchema.safeParse({ email: values.email, password: text(form, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };

  const { keep } = values;
  const supabase = await createClient({ keep });
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: explain(error), values };
  if (!(await startSession(supabase, keep))) return { error: "Couldn’t sign you in. Try again.", values };

  revalidatePath("/", "layout");
  redirect(safeNext(text(form, "next")));
}

export type ChangePasswordState = { error?: string; done?: boolean };

export async function changePassword(_prev: ChangePasswordState, form: FormData): Promise<ChangePasswordState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: text(form, "currentPassword"),
    newPassword: text(form, "newPassword"),
    confirmPassword: text(form, "confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  // The email comes from the verified session, never from the form.
  const user = await getCurrentUser();
  if (!user?.email) return { error: "Sign in again to change your password." };

  // An open session alone isn't enough: whoever is at the keyboard must know the password.
  // Checking it opens a new session, which lasts as long as this one was meant to.
  const keep = (await cookies()).has(KEEP_COOKIE);
  const supabase = await createClient({ keep });
  const { currentPassword, newPassword } = parsed.data;
  const { error: wrong } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (wrong) {
    return { error: wrong.code === "invalid_credentials" ? "Your current password isn’t right." : explain(wrong) };
  }
  if (!(await startSession(supabase, keep))) return { error: "Sign in again to change your password." };

  const { error } = await supabase.auth.updateUser({ password: newPassword, current_password: currentPassword });
  if (error) return { error: explain(error) };

  // Anyone still signed in elsewhere with the old password is signed out.
  const { error: others } = await supabase.auth.signOut({ scope: "others" });
  if (others) console.error("changePassword: could not sign out other sessions", others.code);

  return { done: true };
}

export type ForgotPasswordState = AuthState & { sentTo?: string };

/** Emails a reset link. Never says whether the address has an account. */
export async function requestPasswordReset(_prev: ForgotPasswordState, form: FormData): Promise<ForgotPasswordState> {
  const values = { email: text(form, "email") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };

  // Next.js has already checked Origin against the host; Supabase checks it against its redirect list.
  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: origin ? `${origin}/auth/confirm?next=/reset-password` : undefined,
  });
  if (error) return { error: explain(error), values };

  return { sentTo: parsed.data.email };
}

export type ResetPasswordState = { error?: string; done?: boolean };

/** Sets a new password after following the emailed link. */
export async function resetPassword(_prev: ResetPasswordState, form: FormData): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse({
    newPassword: text(form, "newPassword"),
    confirmPassword: text(form, "confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  // Checked here too, not just on the page: actions can be called directly.
  if (!(await getResetEmail())) return { error: "This reset link has expired. Ask for a new one." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) return { error: explain(error) };

  const { error: others } = await supabase.auth.signOut({ scope: "others" });
  if (others) console.error("resetPassword: could not sign out other sessions", others.code);

  revalidatePath("/", "layout");
  return { done: true };
}

/** Signs out this device only. */
export async function signOut() {
  await endSession("local");
}

/** Signs out every device, this one included. */
export async function signOutEverywhere() {
  await endSession("global");
}

async function endSession(scope: "local" | "global") {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope });
  if (error) console.error(`signOut: ${scope} sign-out failed`, error.code);
  else (await cookies()).delete(KEEP_COOKIE);
  revalidatePath("/", "layout");
  redirect("/login");
}
