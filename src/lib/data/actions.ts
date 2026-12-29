"use server";

import { revalidatePath } from "next/cache";

import { categorySchema } from "@/lib/validations/category";
import { contactSchema } from "@/lib/validations/contact";
import { entrySchema, entryTargetSchema, type EntryTarget } from "@/lib/validations/entry";
import {
  createCategory,
  createContact,
  deleteCategory,
  deleteContact,
  deleteEntry,
  saveEntry,
  updateCategory,
  updateContact,
} from ".";

export type AddCategoryResult =
  | { ok: true; category: { id: string; name: string; color: string | null; icon: string | null } }
  | { ok: false; error: string };

export async function addCategory(input: unknown): Promise<AddCategoryResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form" };

  const result = await createCategory(parsed.data);
  if (!result.ok) return result;

  // Categories show in the layout (quick add), Settings and Expenses.
  revalidatePath("/", "layout");
  const { id, name, color, icon } = result.category;
  return { ok: true, category: { id, name, color, icon } };
}

export type AddContactResult = { ok: true; contact: { id: string; name: string } } | { ok: false; error: string };

export async function addContact(input: unknown): Promise<AddContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form" };

  const result = await createContact(parsed.data);
  if (!result.ok) return result;

  // Contacts show in the layout (quick-add pickers), Ledger, statements and Dashboard.
  revalidatePath("/", "layout");
  const { id, name } = result.contact;
  return { ok: true, contact: { id, name } };
}

export async function editContact(id: string, input: unknown): Promise<AddContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form" };

  const result = await updateContact(id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/", "layout");
  return { ok: true, contact: { id: result.contact.id, name: result.contact.name } };
}

export async function removeContact(id: string): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  const result = await deleteContact(id);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function editCategory(id: string, input: unknown): Promise<AddCategoryResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form" };

  const result = await updateCategory(id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/", "layout");
  const { name, color, icon } = result.category;
  return { ok: true, category: { id, name, color, icon } };
}

export async function removeCategory(
  id: string,
): Promise<{ ok: true; name: string; moved: number } | { ok: false; error: string }> {
  const result = await deleteCategory(id);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

type EntryResult = { ok: true } | { ok: false; error: string };

/** Adds or edits an entry (see `saveEntry`). */
export async function submitEntry(input: unknown, target: EntryTarget): Promise<EntryResult> {
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form" };

  const where = entryTargetSchema.safeParse(target);
  if (!where.success) return { ok: false, error: "Something went wrong. Close this and try again." };

  const result = await saveEntry(parsed.data, where.data);
  // Entries feed balances, totals and lists on every screen.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function removeEntry(target: { table: "expense" | "ledger"; id: string }): Promise<EntryResult> {
  const result = await deleteEntry(target);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
