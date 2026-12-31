"use client";

import { Check, Monitor, Moon, Palette, Sun } from "lucide-react";
import Link from "next/link";
import { useId, useState, type CSSProperties, type ReactNode } from "react";

import { Segmented } from "@/components/hisab/segmented";
import { DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { THEMES, type ThemeChoice, type ThemeId, type Tone } from "@/lib/themes";
import { cn } from "@/lib/utils";

import { setMode, setTheme, useThemeChoice } from "./use-theme";

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "auto", label: "Auto", icon: Monitor },
] as const;

/** A tone's themes: the one with several backgrounds, and the rest. */
const themesFor = (tone: Tone, family: string) => ({
  family,
  backgrounds: THEMES.filter((t) => "family" in t && t.family === family),
  single: THEMES.filter((t) => t.tone === tone && !("family" in t)),
});
const TONES = { light: themesFor("light", "Afterglow"), dark: themesFor("dark", "Twilight") };

/** The strong color at the top of a light page, scaled down to a preview. */
const PREVIEW = { "--sky": "2.25rem" } as CSSProperties;

const choiceStyle = (selected: boolean) =>
  cn(
    "cursor-pointer border transition active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
    selected ? "border-primary ring-1 ring-primary" : "hover:bg-sunken",
  );

/** Light, dark or auto first, then only the themes that fit. Auto has a favorite for each. */
export function ThemePicker() {
  const choice = useThemeChoice();
  const mode = choice?.mode;

  return (
    <div className="flex flex-col gap-4">
      <Segmented label="Brightness" role="radiogroup" options={MODES} value={mode} onChange={setMode} className="sm:max-w-80" />
      {mode === "auto" ? (
        <>
          <p className="text-[13px] text-muted-foreground">Follows your device: one theme when it is light, one when it is dark.</p>
          <ToneThemes tone="light" title="When light" current={choice?.light} />
          <ToneThemes tone="dark" title="When dark" current={choice?.dark} />
        </>
      ) : (
        // Before hydration the choice isn't known, so this only keeps the room.
        <div className={cn(!mode && "invisible")}>
          <ToneThemes key={mode} tone={mode ?? "dark"} current={mode && choice?.[mode]} />
        </div>
      )}
    </div>
  );
}

function ToneThemes({ tone, title, current }: { tone: Tone; title?: string; current?: ThemeId }) {
  const name = useId();
  const { family, backgrounds, single } = TONES[tone];
  const open = backgrounds.some((t) => t.id === current);
  // Coming back to the family brings back the background it had.
  const [last, setLast] = useState<ThemeId>(backgrounds[0].id);
  if (open && current && current !== last) setLast(current);

  return (
    <div role="group" aria-label={title ?? `${tone === "dark" ? "Dark" : "Light"} themes`} className="flex flex-col gap-2">
      {title && <SmallTitle>{title}</SmallTitle>}
      <ThemeCard name={name} label={family} note={open ? undefined : `${backgrounds.length} backgrounds`} selected={open} onSelect={() => setTheme(last)}>
        {backgrounds.map((t) => (
          <Preview key={t.id} id={t.id} />
        ))}
      </ThemeCard>
      {open && <Backgrounds family={family} themes={backgrounds} current={current} />}
      <div className={cn("grid grid-cols-2 gap-2", single.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-4")}>
        {single.map((t) => (
          <ThemeCard key={t.id} name={name} label={t.name} selected={t.id === current} onSelect={() => setTheme(t.id)}>
            <Preview id={t.id} />
          </ThemeCard>
        ))}
      </div>
    </div>
  );
}

const SmallTitle = ({ children }: { children: ReactNode }) => (
  <span aria-hidden className="text-[13px] font-semibold">
    {children}
  </span>
);

function ThemeCard({
  name,
  label,
  note,
  selected,
  onSelect,
  children,
}: {
  name: string;
  label: string;
  note?: string;
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <label className={cn("relative flex min-w-0 flex-col gap-2 rounded-lg p-2", choiceStyle(selected))}>
      <input type="radio" name={name} checked={selected} onChange={onSelect} className="sr-only" />
      <span aria-hidden className="flex overflow-hidden rounded-md border">
        {children}
      </span>
      <span className="flex h-5 items-center justify-between gap-1 px-0.5 text-[13px] font-semibold">
        <span className="truncate">
          {label}
          {note && <span className="font-medium text-muted-foreground"> {note}</span>}
        </span>
        {selected && <Check className="size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />}
      </span>
    </label>
  );
}

/** A small page with one card, in the theme's own colors. */
function Preview({ id }: { id: ThemeId }) {
  return (
    <span data-theme={id} style={PREVIEW} className="flex h-20 min-w-0 flex-1 flex-col justify-end bg-background bg-(image:--page-glow) p-2">
      <span className="flex items-center gap-1.5 rounded-sm glass p-1.5">
        <span className="size-3.5 shrink-0 rounded-full bg-brand-gradient" />
        <span className="h-1.5 min-w-0 flex-1 rounded-full bg-muted-foreground/50" />
        <span className="size-1.5 shrink-0 rounded-full bg-get-mark" />
        <span className="size-1.5 shrink-0 rounded-full bg-give-mark" />
      </span>
    </span>
  );
}

function Backgrounds({ family, themes, current }: { family: string; themes: readonly { id: ThemeId; name: string }[]; current?: ThemeId }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={`${family} background`} className="flex flex-col gap-2 py-1">
      <SmallTitle>{family} background</SmallTitle>
      <div className="grid grid-cols-3 gap-2 sm:max-w-md">
        {themes.map((t) => (
          <label
            key={t.id}
            className={cn("relative flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-full px-1 text-xs font-semibold sm:text-[13px]", choiceStyle(t.id === current))}
          >
            <input type="radio" name={name} checked={t.id === current} onChange={() => setTheme(t.id)} className="sr-only" />
            <span
              data-theme={t.id}
              aria-hidden
              className="size-3.5 shrink-0 rounded-full border border-line-strong bg-background bg-(image:--page-glow) max-[359px]:hidden"
            />
            <span className="truncate">{t.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

/** The short version for the account menu: light, dark or auto, and the way to all themes. */
export function ThemeMenuItems() {
  const choice = useThemeChoice();
  const item = "h-11 gap-2.5 px-2.5 font-semibold";

  return (
    <>
      <DropdownMenuRadioGroup aria-label="Color theme" value={choice?.mode} onValueChange={(mode) => setMode(mode as ThemeChoice["mode"])}>
        {MODES.map(({ value, label, icon: Icon }) => (
          <DropdownMenuRadioItem key={value} value={value} className={item}>
            <Icon className="size-5 text-muted-foreground" aria-hidden />
            {label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuItem asChild className={item}>
        <Link href="/settings">
          <Palette className="size-5 text-muted-foreground" aria-hidden />
          All themes
        </Link>
      </DropdownMenuItem>
    </>
  );
}
