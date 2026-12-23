"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Two to four choices in one round track. The selected one sits on a raised pill. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  role = "tablist",
  className,
}: {
  label: string;
  options: readonly { value: T; label: string; icon?: LucideIcon; disabled?: boolean; selectedClassName?: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
  /** "tablist" switches or filters what is shown; "radiogroup" sets a preference. */
  role?: "tablist" | "radiogroup";
  className?: string;
}) {
  const tabs = role === "tablist";
  return (
    <div
      role={role}
      aria-label={label}
      className={cn("grid h-11 auto-cols-[minmax(max-content,1fr)] grid-flow-col rounded-full bg-sunken p-1", className)}
    >
      {options.map(({ value: v, label: text, icon: Icon, disabled, selectedClassName }) => {
        const selected = v === value;
        return (
          <button
            key={v}
            type="button"
            role={tabs ? "tab" : "radio"}
            aria-selected={tabs ? selected : undefined}
            aria-checked={tabs ? undefined : selected}
            disabled={disabled}
            onClick={() => onChange(v)}
            className={cn(
              "flex min-w-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold max-[359px]:text-xs whitespace-nowrap transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-primary",
              selected ? cn("bg-card text-foreground dark:bg-line-strong/50", selectedClassName) : "text-muted-foreground hover:text-foreground",
            )}
          >
            {Icon && <Icon className="size-4" aria-hidden />}
            {text}
          </button>
        );
      })}
    </div>
  );
}
