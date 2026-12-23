"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";

import { AuthField } from "@/components/auth/auth-field";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { signIn, type AuthState } from "@/lib/auth/actions";
import { button, textLink } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { loginSchema } from "@/lib/validations/auth";

const LINK_ERRORS: Record<string, string> = {
  link: "That link has expired or was already used. Sign in with your password instead.",
};

/** Sign-in form. Accounts are created by the owner in Supabase, so there is no sign-up. Reads `?next=` and `?error=` from the URL. */
export function AuthForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const linkError = LINK_ERRORS[params.get("error") ?? ""];

  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  const { errors, hasErrors, formProps } = useFieldErrors(loginSchema);
  const [showPassword, setShowPassword] = useState(false);

  const error = state.error ?? linkError;

  return (
    <form action={action} className="flex flex-col gap-3" {...formProps}>
      <input type="hidden" name="next" value={next} />

      <AuthField
        icon={Mail}
        label="Email"
        error={errors.email}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        defaultValue={state.values?.email}
      />

      <AuthField
        icon={Lock}
        label="Password"
        error={errors.password}
        name="password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="-mr-2 flex size-9 items-center justify-center rounded-full hover:text-foreground"
          >
            {showPassword ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
          </button>
        }
      />

      <Link href="/forgot-password" className={cn(textLink, "self-end")}>
        Forgot password?
      </Link>

      {error && !hasErrors && (
        <p role="alert" className="text-sm font-semibold text-give">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={cn(button.primary, "mt-1")}
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>

      <p className="pt-1 text-center text-sm text-muted-foreground">
        HisabNex is private. Ask the owner for access.
      </p>
    </form>
  );
}
