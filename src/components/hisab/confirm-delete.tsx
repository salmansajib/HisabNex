"use client";

import { TriangleAlert } from "lucide-react";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
import { useState, useTransition } from "react";
import { useNeedsConnection } from "@/components/offline/connection";
import { button } from "@/lib/ui";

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
  local = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  consequences?: React.ReactNode[];
  confirmLabel?: string;
  /** Only removes something from this device, so it also works without a connection. */
  local?: boolean;
  onConfirm: () => Promise<string | void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const blocked = useNeedsConnection() && !local;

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
        <AlertDialogPrimitive.Overlay className="fixed inset-0 z-50 bg-(--scrim) duration-250 ease-glide data-closed:duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <AlertDialogPrimitive.Content className="glass-sheet fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl p-6 duration-250 ease-glide data-closed:duration-150 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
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
            <ul className="flex flex-col gap-1.5 rounded-lg bg-sunken px-4 py-3 text-[13px] font-medium">
              {consequences.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-give" aria-hidden />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          )}

          {blocked && !pending && (
            <p role="status" className="text-center text-sm font-semibold text-muted-foreground">
              You’re offline. This needs a connection.
            </p>
          )}

          {error && (
            <p role="alert" className="text-center text-sm font-semibold text-give">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <AlertDialogPrimitive.Cancel
              disabled={pending}
              className={button.quiet}
            >
              Cancel
            </AlertDialogPrimitive.Cancel>
            <AlertDialogPrimitive.Action
              onClick={confirm}
              disabled={pending || blocked}
              className={button.gave}
            >
              {pending ? (blocked ? "Waiting…" : "Deleting…") : confirmLabel}
            </AlertDialogPrimitive.Action>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
