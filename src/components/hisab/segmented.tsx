"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

import { useGlide } from "@/components/motion/use-glide";

/** Two to four choices in one round track. The selected one sits on a raised pill that slides to the next choice. */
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
  const group = useGlide<HTMLDivElement>(value);
  return (
    <div
      ref={group}
      role={role}
      aria-label={label}
      className={cn("relative isolate grid h-11 auto-cols-[minmax(max-content,1fr)] grid-flow-col rounded-full bg-sunken p-1", className)}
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
              "relative flex min-w-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold max-[359px]:text-xs whitespace-nowrap transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-primary",
              selected ? cn("text-foreground", selectedClassName) : "text-muted-foreground hover:text-foreground",
            )}
          >
            {selected && (
              <span data-marker aria-hidden className="absolute inset-0 origin-top-left rounded-full bg-card shadow-sm dark:bg-line-strong/50 dark:shadow-none" />
            )}
            {Icon && <Icon className="z-10 size-4" aria-hidden />}
            <span className="z-10">{text}</span>
          </button>
        );
      })}
    </div>
  );
}
