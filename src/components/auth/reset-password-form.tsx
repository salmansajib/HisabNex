"use client";

import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { toast } from "sonner";

import { AuthField } from "@/components/auth/auth-field";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { resetPassword, type ResetPasswordState } from "@/lib/auth/actions";
import { button } from "@/lib/ui";
import { resetPasswordSchema } from "@/lib/validations/auth";

const FIELDS = [
  { name: "newPassword", label: "New password (8+ characters)" },
  { name: "confirmPassword", label: "New password again" },
] as const;

/** Sets a new password, then opens the app. `email` is only a hint for password managers. */
export function ResetPasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ResetPasswordState, FormData>(async (prev, form) => {
    const result = await resetPassword(prev, form);
    if (result.done) {
      toast.success("Password changed");
      router.replace("/dashboard");
    }
    return result;
  }, {});
  const { errors, hasErrors, formProps } = useFieldErrors(resetPasswordSchema);

  return (
    <form action={action} className="flex flex-col gap-3" {...formProps}>
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />

      {FIELDS.map(({ name, label }) => (
        <AuthField
          key={name}
          icon={Lock}
          label={label}
          error={errors[name]}
          name={name}
          type="password"
          autoComplete="new-password"
        />
      ))}

      {state.error && !hasErrors && (
        <p role="alert" className="text-sm font-semibold text-give">
          {state.error}
        </p>
      )}

      <p className="text-xs text-muted-foreground">Your other devices will be signed out.</p>

      <button type="submit" disabled={pending || state.done} className={button.primary}>
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
