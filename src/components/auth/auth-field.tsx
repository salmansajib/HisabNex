import type { LucideIcon } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

import { field, fieldInput } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** A text field with its own error message underneath. */
export function AuthField({
  icon: Icon,
  label,
  error,
  trailing,
  ...input
}: { icon: LucideIcon; label: string; error?: string; trailing?: ReactNode } & ComponentProps<"input">) {
  const errorId = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <label className={cn(field, error && "ring-2 ring-give/50 focus-within:ring-give/50")}>
        <Icon className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">{label}</span>
        <input
          required
          placeholder={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...input}
          className={fieldInput}
        />
        {trailing}
      </label>
      {error && (
        <p id={errorId} role="alert" className="px-4 text-xs font-semibold text-give">
          {error}
        </p>
      )}
    </div>
  );
}
