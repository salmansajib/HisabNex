"use client";

import { Check, Palette } from "lucide-react";
import { Fragment, useId, type CSSProperties } from "react";

import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

import { setTheme, useCurrentTheme } from "./use-theme";

const GROUPS = [
  { name: "Dark", themes: THEMES.filter((t) => t.tone === "dark") },
  { name: "Light", themes: THEMES.filter((t) => t.tone === "light") },
];

/** The strong color at the top of a light page, scaled down to a preview. */
const PREVIEW = { "--sky": "2.25rem" } as CSSProperties;

/** All themes as small previews, drawn in each theme's own colors. */
export function ThemePicker({ className }: { className?: string }) {
  const current = useCurrentTheme()?.id;
  const name = useId();

  return (
    <div role="radiogroup" aria-label="Color theme" className={cn("flex flex-col gap-4", className)}>
      {GROUPS.map((group) => (
        <div key={group.name} role="group" aria-label={group.name} className="flex flex-col gap-2">
          <span aria-hidden className="text-xs font-semibold text-muted-foreground">
            {group.name}
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {group.themes.map((t) => {
              const selected = t.id === current;
              return (
                <label
                  key={t.id}
                  className={cn(
                    "relative flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg border p-2 transition active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                    selected ? "border-primary ring-1 ring-primary" : "hover:bg-sunken",
                  )}
                >
                  <input
                    type="radio"
                    name={name}
                    value={t.id}
                    checked={selected}
                    onChange={() => setTheme(t.id)}
                    className="sr-only"
                  />
                  <span
                    data-theme={t.id}
                    aria-hidden
                    style={PREVIEW}
                    className="flex h-20 flex-col justify-end rounded-md border bg-background bg-(image:--page-glow) p-2"
                  >
                    <span className="flex items-center gap-1.5 rounded-sm glass p-1.5">
                      <span className="size-3.5 shrink-0 rounded-full bg-brand-gradient" />
                      <span className="h-1.5 min-w-0 flex-1 rounded-full bg-muted-foreground/50" />
                      <span className="size-1.5 shrink-0 rounded-full bg-get-mark" />
                      <span className="size-1.5 shrink-0 rounded-full bg-give-mark" />
                    </span>
                  </span>
                  <span className="flex h-5 items-center justify-between gap-1 px-0.5 text-[13px] font-semibold">
                    <span className="truncate">{t.name}</span>
                    {selected && <Check className="size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The same themes as a submenu, for the account menu. */
export function ThemeSubMenu() {
  const current = useCurrentTheme()?.id;

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="h-11 gap-2.5 px-2.5 font-semibold">
        <Palette className="size-5 text-muted-foreground" aria-hidden />
        Color theme
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent sideOffset={8} collisionPadding={16} className="w-48">
          <DropdownMenuRadioGroup value={current} onValueChange={setTheme}>
            {GROUPS.map((group, i) => (
              <Fragment key={group.name}>
                {i > 0 && <DropdownMenuSeparator />}
                {group.themes.map((t) => (
                  <DropdownMenuRadioItem key={t.id} value={t.id} className="h-11 gap-2.5 px-2.5 font-semibold">
                    <span
                      data-theme={t.id}
                      aria-hidden
                      className="flex size-5 items-center justify-center rounded-full border border-line-strong bg-background"
                    >
                      <span className="size-2.5 rounded-full bg-brand-gradient" />
                    </span>
                    {t.name}
                  </DropdownMenuRadioItem>
                ))}
              </Fragment>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  );
}
