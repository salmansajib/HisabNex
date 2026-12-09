"use client";

import { Eye, EyeOff, Lock, Mail, MailCheck, User } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";

import { signIn, signUp, type AuthState } from "@/lib/auth/actions";

const field =
  "flex h-12 items-center gap-2.5 rounded-2xl bg-muted px-3.5 text-muted-foreground focus-within:ring-2 focus-within:ring-primary/40";
const input =
  "min-w-0 flex-1 bg-transparent text-[15px] font-medium text-foreground outline-none placeholder:text-muted-foreground";

const LINK_ERRORS: Record<string, string> = {
  link: "That link has expired or was already used. Sign in, or sign up again for a new link.",
};

/** Sign-in and sign-up form. Reads `?next=` and `?error=` from the URL. */
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const linkError = LINK_ERRORS[params.get("error") ?? ""];

  const [state, action, pending] = useActionState<AuthState, FormData>(isSignup ? signUp : signIn, {});
  const [showPassword, setShowPassword] = useState(false);

  if (state.notice) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <h2 className="text-lg font-bold">Check your email</h2>
        <p className="text-sm text-muted-foreground">{state.notice}</p>
        <Link href="/login" className="mt-2 text-sm font-semibold text-primary">
          Back to sign in
        </Link>
      </div>
    );
  }

  const error = state.error ?? linkError;
  const otherHref = `${isSignup ? "/login" : "/signup"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <input type="hidden" name="next" value={next} />

      {isSignup && (
        <label className={field}>
          <User className="size-[18px] shrink-0" aria-hidden />
          <span className="sr-only">Your name</span>
          <input
            name="fullName"
            autoComplete="name"
            required
            maxLength={80}
            placeholder="Your name"
            defaultValue={state.values?.fullName}
            className={input}
          />
        </label>
      )}

      <label className={field}>
        <Mail className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Email</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="Email"
          defaultValue={state.values?.email}
          className={input}
        />
      </label>

      <label className={field}>
        <Lock className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Password</span>
        <input
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={isSignup ? 8 : undefined}
          placeholder={isSignup ? "Password (8+ characters)" : "Password"}
          className={input}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? "Hide password" : "Show password"}
          className="-mr-1 flex size-8 items-center justify-center rounded-full hover:text-foreground"
        >
          {showPassword ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
        </button>
      </label>

      {error && (
        <p role="alert" className="text-sm font-semibold text-give">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 flex h-12 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        {isSignup ? (pending ? "Creating account…" : "Create account") : pending ? "Signing in…" : "Sign in"}
      </button>

      <p className="pt-1 text-center text-sm text-muted-foreground">
        {isSignup ? "Already have an account? " : "New to HisabNex? "}
        <Link href={otherHref} className="font-semibold text-primary">
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
