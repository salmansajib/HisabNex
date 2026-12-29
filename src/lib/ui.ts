/**
 * Shared class names, so the same kind of element looks the same on every screen.
 *
 * Shapes: cards, lists and dialogs are rounded-xl (18px); tiles inside a card are
 * rounded-lg (13px); anything you press or type in is fully round.
 * Press: everything you press shrinks a little, big things less than small ones.
 * Sizes: controls are 44px tall (h-11), chips 36px (h-9), list rows 64px (h-16).
 */

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const BUTTON = `flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold whitespace-nowrap transition active:scale-[0.98] disabled:opacity-60 ${FOCUS}`;

/** Buttons. One solid button per form or dialog; the rest are quiet or plain. */
export const button = {
  primary: `${BUTTON} bg-primary text-primary-foreground`,
  gave: `${BUTTON} bg-give text-give-foreground`,
  got: `${BUTTON} bg-get text-get-foreground`,
  gradient: `${BUTTON} bg-brand-gradient glow-brand hover:brightness-105`,
  /** On the page background. */
  surface: `${BUTTON} glass hover:bg-sunken`,
  /** Inside a card. */
  quiet: `${BUTTON} bg-sunken hover:brightness-95 dark:hover:brightness-125`,
  plain: `${BUTTON} text-muted-foreground hover:bg-sunken hover:text-foreground`,
  danger: `${BUTTON} text-give hover:bg-give/10`,
};

/** A round button with only an icon. Add an aria-label. */
export const iconButton = `flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition active:scale-[0.94] hover:bg-sunken hover:text-foreground ${FOCUS}`;

/** A small text link, such as "Forgot password?" under a field. */
export const textLink = `rounded-full px-1 py-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`;

/** The box around a text input, inside a card or dialog. */
export const field =
  "flex h-11 items-center gap-2.5 rounded-full bg-sunken px-4 text-muted-foreground focus-within:ring-2 focus-within:ring-primary/40";

/** The input itself. 16px on touch screens, so iPhones don't zoom in. */
export const fieldInput =
  "min-w-0 flex-1 bg-transparent text-[15px] font-medium pointer-coarse:text-base text-foreground outline-none placeholder:text-muted-foreground";

const CHIP = `flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap transition active:scale-[0.96] ${FOCUS}`;

/** A pill for picking or filtering. The selected one is solid. */
export const chip = (selected = false) =>
  selected ? `${CHIP} border border-primary bg-primary text-primary-foreground` : `${CHIP} glass text-foreground hover:bg-sunken`;

/** The dashed "New …" chip at the end of a chip row. */
export const chipNew = `${CHIP} border border-dashed border-muted-foreground/40 text-muted-foreground hover:text-foreground`;

const ROW = `flex h-16 w-full items-center gap-3 text-left transition active:scale-[0.985] hover:bg-sunken ${FOCUS}`;

/** A list row that is its own tile on the page. Stack them with gap-2. */
export const rowTile = `${ROW} glass rounded-xl px-3.5`;

/** A list row inside a card. Give the list -mx-2 so its text lines up with the card title. */
export const rowInCard = `${ROW} rounded-lg px-2`;

/** The row at the top of every page. From `md` up its height is fixed, so the first cards start on the same line on all of them. */
export const pageHeader = "on-sky flex min-h-11 items-center gap-3 md:h-14";
