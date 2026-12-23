"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

import { AuthField } from "@/components/auth/auth-field";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { requestPasswordReset, type ForgotPasswordState } from "@/lib/auth/actions";
import { button, textLink } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { forgotPasswordSchema } from "@/lib/validations/auth";

/** Asks for an email address and sends a reset link to it. Reads `?error=link` from the URL. */
export function ForgotPasswordForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<ForgotPasswordState, FormData>(requestPasswordReset, {});
  const { errors, hasErrors, formProps } = useFieldErrors(forgotPasswordSchema);

  if (state.sentTo) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="text-sm break-words">
          If <strong className="font-semibold">{state.sentTo}</strong> has an account, a reset link is on its way. Check
          your spam folder if it doesn’t arrive in a few minutes.
        </p>
        <Link href="/login" className={button.quiet}>
          Back to sign in
        </Link>
      </div>
    );
  }

  const error =
    state.error ??
    (params.get("error") === "link" ? "That reset link has expired or was already used. Ask for a new one." : undefined);

  return (
    <form action={action} className="flex flex-col gap-3" {...formProps}>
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

      {error && !hasErrors && (
        <p role="alert" className="text-sm font-semibold text-give">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={cn(button.primary, "mt-1")}>
        {pending ? "Sending…" : "Send reset link"}
      </button>

      <Link href="/login" className={cn(textLink, "self-center")}>
        Back to sign in
      </Link>
    </form>
  );
}
