"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AddCategoryChip, AddCategoryForm } from "@/components/hisab/add-category";
import { ConfirmDelete } from "@/components/hisab/confirm-delete";
import { removeCategory } from "@/lib/data/actions";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ManagedCategory = {
  id: string;
  name: string;
  color: string | null;
  expenseCount: number;
  expenseTotal: number;
};

/** Matches FALLBACK_CATEGORY in the data layer: deleted categories' expenses move here. */
const FALLBACK = "other";
const isFallback = (c: { name: string }) => c.name.toLowerCase() === FALLBACK;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Settings: category chips. Tap one to rename, recolor or delete it. */
export function CategoryManager({ categories }: { categories: ManagedCategory[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // Kept after closing so the dialog doesn't change text while it fades out.
  const [deleting, setDeleting] = useState<ManagedCategory | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const current = categories.find((c) => c.id === editing);
  const otherColors = (id?: string) => categories.filter((c) => c.id !== id).map((c) => c.color);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setAdding(false);
              setEditing(editing === c.id ? null : c.id);
            }}
            aria-pressed={editing === c.id}
            aria-label={`Edit ${c.name}`}
            className={cn(
              "group flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
              editing === c.id ? "bg-glass-hi ring-2 ring-primary" : "bg-muted hover:bg-glass-hi",
            )}
          >
            <span className="size-2 rounded-full" style={{ background: c.color ?? undefined }} aria-hidden />
            {c.name}
            <Pencil className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
          </button>
        ))}
        {!adding && (
          <AddCategoryChip
            onClick={() => {
              setEditing(null);
              setAdding(true);
            }}
          />
        )}
      </div>

      {adding && (
        <AddCategoryForm usedColors={otherColors()} onAdded={() => setAdding(false)} onCancel={() => setAdding(false)} />
      )}

      {current && (
        <div className="flex flex-col gap-1.5">
          <AddCategoryForm
            key={current.id}
            category={current}
            usedColors={otherColors(current.id)}
            lockName={isFallback(current)}
            onAdded={() => setEditing(null)}
            onCancel={() => setEditing(null)}
            extra={
              !isFallback(current) && (
                <button
                  type="button"
                  onClick={() => {
                    setDeleting(current);
                    setConfirmOpen(true);
                  }}
                  className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-give transition-colors hover:bg-give/10"
                >
                  <Trash2 className="size-4" aria-hidden />
                  Delete
                </button>
              )
            }
          />
          <p className="px-1 text-xs text-muted-foreground">
            {isFallback(current)
              ? "“Other” can’t be renamed or deleted: expenses from deleted categories move here."
              : current.expenseCount
                ? `Used by ${plural(current.expenseCount, "expense")} (${formatMoney(current.expenseTotal)}).`
                : "Not used by any expense yet."}
          </p>
        </div>
      )}

      <ConfirmDelete
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${deleting?.name ?? "category"}?`}
        description="This can’t be undone."
        consequences={
          deleting?.expenseCount
            ? [
                `${plural(deleting.expenseCount, "expense")} (${formatMoney(deleting.expenseTotal)}) move to “Other”. They aren’t deleted, and monthly totals stay the same.`,
                `“${deleting.name}” disappears from the pickers and the category breakdown.`,
              ]
            : [`No expenses use “${deleting?.name}”, so nothing else changes.`]
        }
        confirmLabel="Delete category"
        onConfirm={async () => {
          if (!deleting) return;
          const result = await removeCategory(deleting.id);
          if (!result.ok) return result.error;
          setEditing(null);
          toast.success(`Deleted “${result.name}”`, {
            description: result.moved ? `${plural(result.moved, "expense")} moved to “Other”.` : undefined,
          });
        }}
      />
    </div>
  );
}
