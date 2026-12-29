import { z } from "zod";

import { isCategoryIcon } from "@/lib/category-icons";

/** Colors offered when adding a category. The first one not already in use is preselected. */
export const CATEGORY_COLORS = [
  "#f97316",
  "#3b82f6",
  "#eab308",
  "#8b5cf6",
  "#ec4899",
  "#10b981",
  "#06b6d4",
  "#ef4444",
  "#6366f1",
  "#14b8a6",
  "#84cc16",
  "#737373",
] as const;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Give it a name").max(60, "Keep the name under 60 characters"),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Pick a color"),
  /** A key of CATEGORY_ICONS. Null shows the initials. */
  icon: z.string().refine(isCategoryIcon, "Pick an icon from the list").nullable(),
});
export type CategoryInput = z.infer<typeof categorySchema>;
