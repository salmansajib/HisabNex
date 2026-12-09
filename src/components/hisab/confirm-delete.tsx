"use client";

import { TriangleAlert } from "lucide-react";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
import { useState, useTransition } from "react";

/**
 * The warning shown before ANY delete in HisabNex. Every delete goes through this:
 * - an alert dialog, so clicking outside doesn't dismiss it and Cancel has focus;
 * - `consequences` spell out what else disappears (entries, expenses, balances);
 * - `onConfirm` runs the delete; return an error string to keep the dialog open.
 */
export function ConfirmDelete({
  open,
  onOpenChange,
  title,
  description,
  consequences = [],
  confirmLabel = "Delete",
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  consequences?: React.ReactNode[];
  confirmLabel?: string;
  onConfirm: () => Promise<string | void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const confirm = (e: React.MouseEvent) => {
    // Keep the dialog open until the delete finishes.
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const failed = await onConfirm();
      if (failed) setError(failed);
      else onOpenChange(false);
    });
  };

  return (
    <AlertDialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (!next) setError(null);
        onOpenChange(next);
      }}
    >
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/20 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <AlertDialogPrimitive.Content className="glass-sheet fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-[32px] p-6 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-give/15 text-give">
              <TriangleAlert className="size-6" aria-hidden />
            </span>
            <AlertDialogPrimitive.Title className="text-lg font-bold">{title}</AlertDialogPrimitive.Title>
            <AlertDialogPrimitive.Description className="text-sm text-muted-foreground">
              {description ?? "This can’t be undone."}
            </AlertDialogPrimitive.Description>
          </div>

          {consequences.length > 0 && (
            <ul className="flex flex-col gap-1.5 rounded-2xl bg-muted px-4 py-3 text-[13px] font-medium">
              {consequences.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-give" aria-hidden />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p role="alert" className="text-center text-sm font-semibold text-give">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <AlertDialogPrimitive.Cancel
              disabled={pending}
              className="h-12 rounded-full bg-muted text-[15px] font-semibold disabled:opacity-60"
            >
              Cancel
            </AlertDialogPrimitive.Cancel>
            <AlertDialogPrimitive.Action
              onClick={confirm}
              disabled={pending}
              className="h-12 rounded-full bg-give text-[15px] font-bold text-give-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? "Deleting…" : confirmLabel}
            </AlertDialogPrimitive.Action>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
