"use server";

import type { AuthError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { loginSchema, signupSchema } from "@/lib/validations/auth";
import { safeNext } from "./safe-next";

export type AuthState = {
  /** Shown above the button. */
  error?: string;
  /** Shown instead of the form, e.g. "check your email". */
  notice?: string;
  /** Echoed back so the form keeps what was typed (never the password). */
  values?: { email?: string; fullName?: string };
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
      return "Confirm your email first: open the link we sent you.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Sign in instead.";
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
  const values = { email: text(form, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: text(form, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: explain(error), values };

  revalidatePath("/", "layout");
  redirect(safeNext(text(form, "next")));
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const values = { email: text(form, "email"), fullName: text(form, "fullName") };
  const parsed = signupSchema.safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };

  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const next = safeNext(text(form, "next"));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Read by the handle_new_user() trigger to fill profiles.full_name.
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: explain(error), values };

  // With email confirmation on, an existing email comes back as a user with no identities.
  if (data.user && data.user.identities?.length === 0) {
    return { error: "An account with this email already exists. Sign in instead.", values };
  }

  // Email confirmation off: Supabase signs the user in right away.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(next);
  }

  return {
    notice: `We sent a confirmation link to ${parsed.data.email}. Open it to finish signing up.`,
    values,
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
