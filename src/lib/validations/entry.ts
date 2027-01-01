import { z } from "zod";

const amount = z.coerce
  .number({ message: "Enter an amount" })
  .positive("Amount must be more than 0")
  .max(999_999_999_999, "Amount is too large");

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const note = z.string().trim().max(200).optional();

export const expenseSchema = z.object({
  kind: z.literal("expense"),
  amount,
  categoryId: z.string().min(1, "Pick a category"),
  paymentMethod: z.enum(["cash", "card", "mobile_wallet", "bank", "other"]),
  date,
  note,
});

export const ledgerEntrySchema = z.object({
  kind: z.enum(["gave", "got"]),
  amount,
  contactId: z.string().min(1, "Pick a person"),
  date,
  note,
});

/** Bought on credit (বাকিতে কেনা): I owe the shop, and it counts as spending today. */
export const creditPurchaseSchema = z.object({
  kind: z.literal("credit"),
  amount,
  contactId: z.string().min(1, "Pick the shop or person"),
  categoryId: z.string().min(1, "Pick a category"),
  date,
  note,
});

export const entrySchema = z.discriminatedUnion("kind", [expenseSchema, ledgerEntrySchema, creditPurchaseSchema]);
export type EntryInput = z.infer<typeof entrySchema>;

/** The first problem with each field, keyed by its name, in the order the form shows them. */
export function entryErrors(error: z.ZodError | undefined): Partial<Record<string, string>> {
  const errors: Partial<Record<string, string>> = {};
  for (const issue of error?.issues ?? []) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

/**
 * Which row to write. `edit` changes an existing entry. `new` adds one under an id the
 * form picked, so if the reply is lost and the save is sent again, it can't be added twice.
 */
export const entryTargetSchema = z.object({ mode: z.enum(["new", "edit"]), id: z.guid() });
export type EntryTarget = z.infer<typeof entryTargetSchema>;
