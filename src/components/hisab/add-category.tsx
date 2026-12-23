"use client";

import { Check, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { addCategory, editCategory } from "@/lib/data/actions";
import { button, chipNew, field, fieldInput } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { themed } from "@/lib/themes";
import { CATEGORY_COLORS, categorySchema } from "@/lib/validations/category";

type NewCategory = { id: string; name: string; color: string | null };

/** The chip that opens the add-category form. */
export function AddCategoryChip({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        chipNew,
        className,
      )}
    >
      <Plus className="size-4" aria-hidden />
      New category
    </button>
  );
}

/**
 * Inline form for a new expense category, or for editing one when `category` is
 * given. A <div>, not a <form>, so it can sit inside the quick-add form; Enter
 * still saves. `lockName` keeps the name fixed ("Other"); `extra` sits on the
 * left of the buttons (Settings puts Delete there).
 */
export function AddCategoryForm({
  category,
  usedColors,
  onAdded,
  onCancel,
  lockName = false,
  extra,
}: {
  category?: NewCategory;
  usedColors: (string | null)[];
  onAdded: (category: NewCategory) => void;
  onCancel: () => void;
  lockName?: boolean;
  extra?: React.ReactNode;
}) {
  const used = new Set(usedColors.map((c) => c?.toLowerCase()));
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState<string>(
    category?.color ?? CATEGORY_COLORS.find((c) => !used.has(c)) ?? CATEGORY_COLORS[0],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () => {
    const parsed = categorySchema.safeParse({ name, color });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    startTransition(async () => {
      const result = category ? await editCategory(category.id, parsed.data) : await addCategory(parsed.data);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(`${category ? "Saved" : "Added"} “${result.category.name}”`);
      onAdded(result.category);
    });
  };

  return (
    <div className="glass flex flex-col gap-3 rounded-lg p-4" role="group" data-keyboard-group aria-label={category ? `Edit ${category.name}` : "New category"}>
      <label className={field}>
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: themed(color) }} aria-hidden />
        <span className="sr-only">Category name</span>
        <input
          autoFocus
          value={name}
          readOnly={lockName}
          aria-readonly={lockName}
          maxLength={60}
          placeholder="Category name"
          enterKeyHint="done"
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onCancel();
            }
          }}
          className={fieldInput}
        />
      </label>

      <fieldset>
        <legend className="sr-only">Color</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-pressed={color === c}
              aria-label={`Color ${c}`}
              className={cn(
                "flex size-7 items-center justify-center rounded-full transition-transform active:scale-90",
                color === c && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              )}
              style={{ background: themed(c) }}
            >
              {color === c && <Check className="size-3.5 text-white" aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm font-semibold text-give">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {extra}
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={onCancel} className={button.quiet}>
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className={button.primary}
          >
            {category ? (pending ? "Saving…" : "Save") : pending ? "Adding…" : "Add category"}
          </button>
        </div>
      </div>
    </div>
  );
}

