"use client";

import { KeyRound, Lock } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";

import { AuthField } from "@/components/auth/auth-field";
import { useFieldErrors } from "@/hooks/use-field-errors";
import { changePassword, type ChangePasswordState } from "@/lib/auth/actions";
import { button } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { changePasswordSchema } from "@/lib/validations/auth";

const FIELDS = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: "New password (8+ characters)", autoComplete: "new-password" },
  { name: "confirmPassword", label: "New password again", autoComplete: "new-password" },
] as const;

/** "Change password" button that opens its form in place. `email` is only a hint for password managers. */
export function ChangePassword({ email }: { email: string }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={button.quiet}
      >
        <KeyRound className="size-4" aria-hidden />
        Change password
      </button>
    );
  }

  return <ChangePasswordForm email={email} onClose={() => setOpen(false)} />;
}

function ChangePasswordForm({ email, onClose }: { email: string; onClose: () => void }) {
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(async (prev, form) => {
    const result = await changePassword(prev, form);
    if (result.done) {
      toast.success("Password changed");
      onClose();
    }
    return result;
  }, {});
  const { errors, hasErrors, formProps } = useFieldErrors(changePasswordSchema);

  return (
    <form action={action} className="flex flex-col gap-3" {...formProps}>
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />

      {FIELDS.map(({ name, label, autoComplete }, i) => (
        <AuthField
          key={name}
          icon={Lock}
          label={label}
          error={errors[name]}
          name={name}
          type="password"
          autoComplete={autoComplete}
          autoFocus={i === 0}
        />
      ))}

      {state.error && !hasErrors && (
        <p role="alert" className="text-sm font-semibold text-give">
          {state.error}
        </p>
      )}

      <p className="text-xs text-muted-foreground">Your other devices will be signed out.</p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className={cn(button.quiet, "flex-1")}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className={cn(button.primary, "flex-1")}
        >
          {pending ? "Saving…" : "Save password"}
        </button>
      </div>
    </form>
  );
}
