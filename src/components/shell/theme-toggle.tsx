"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

import { RailTooltip } from "./rail-tooltip";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const subscribe = () => () => {};
/** True after hydration; the theme is unknown on the server. */
function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

/** Segmented Light / Dark / System control. */
export function ThemeToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  return (
    <div role="radiogroup" aria-label="Theme" className={cn("grid grid-cols-3 rounded-full bg-muted p-1", className)}>
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const selected = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={compact ? label : undefined}
            onClick={() => setTheme(value)}
            className={cn(
              "flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors",
              selected ? "bg-glass-hi text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {!compact && label}
          </button>
        );
      })}
    </div>
  );
}

/** One-tap light/dark switch for headers. `withTooltip`: show its name on hover (sidebar rail). */
export function ThemeSwitchButton({ className, withTooltip = false }: { className?: string; withTooltip?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className={cn("group relative flex size-11 items-center justify-center rounded-full border border-border bg-card", className)}
    >
      {dark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
      {withTooltip && <RailTooltip>{dark ? "Light theme" : "Dark theme"}</RailTooltip>}
    </button>
  );
}
