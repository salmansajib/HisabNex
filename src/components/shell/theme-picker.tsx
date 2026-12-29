"use client";

import { Check, Palette } from "lucide-react";
import { useTheme } from "next-themes";
import { useId, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { MOTION_OK } from "@/components/motion/gsap";
import { findTheme, THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};
/** The theme on screen, and a way to change it. Undefined until hydration: the server can't know it. */
function useColorTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  /** Fades to the new colors, where the browser can and the user allows motion. */
  const change = (id: string) => {
    if (!document.startViewTransition || !window.matchMedia(MOTION_OK).matches) return setTheme(id);
    document.startViewTransition(() => flushSync(() => setTheme(id)));
  };
  return { current: mounted ? findTheme(resolvedTheme).id : undefined, setTheme: change };
}

/** All themes as small previews, drawn in each theme's own colors. */
export function ThemePicker({ className }: { className?: string }) {
  const { current, setTheme } = useColorTheme();
  const name = useId();

  return (
    <div role="radiogroup" aria-label="Color theme" className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>
      {THEMES.map((t) => {
        const selected = t.id === current;
        return (
          <label
            key={t.id}
            className={cn(
              "relative flex cursor-pointer flex-col gap-2 rounded-lg border p-2 transition active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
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
            <span data-theme={t.id} aria-hidden className="flex h-16 flex-col justify-end rounded-md border bg-background bg-(image:--page-glow) p-2">
              <span className="flex items-center gap-1.5 rounded-sm glass p-1.5">
                <span className="size-3.5 shrink-0 rounded-full bg-brand-gradient" />
                <span className="h-1.5 min-w-0 flex-1 rounded-full bg-muted-foreground/50" />
                <span className="h-3 w-5 shrink-0 rounded-full bg-primary" />
              </span>
            </span>
            <span className="flex h-5 items-center justify-between gap-1 px-0.5 text-[13px] font-semibold">
              {t.name}
              {selected && <Check className="size-4 text-primary" strokeWidth={2.5} aria-hidden />}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** The same themes as a submenu, for the account menu in the sidebar. */
export function ThemeSubMenu() {
  const { current, setTheme } = useColorTheme();

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="h-11 gap-2.5 px-2.5 font-semibold">
        <Palette className="size-5 text-muted-foreground" aria-hidden />
        Color theme
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent sideOffset={8} collisionPadding={16} className="w-44">
          <DropdownMenuRadioGroup value={current} onValueChange={setTheme}>
            {THEMES.map((t) => (
              <DropdownMenuRadioItem key={t.id} value={t.id} className="h-11 gap-2.5 px-2.5 font-semibold">
                <span
                  data-theme={t.id}
                  aria-hidden
                  className="flex size-5 items-center justify-center rounded-full border border-line-strong bg-background"
                >
                  <span className="size-2.5 rounded-full bg-primary" />
                </span>
                {t.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  );
}
