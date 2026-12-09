import { z } from "zod";

/** Empty inputs become undefined, so optional fields stay optional. */
const optional = (schema: z.ZodString) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

/** A ledger party: a shop or a person. */
export const contactSchema = z.object({
  name: z.string().trim().min(1, "Give them a name").max(80, "Keep the name under 80 characters"),
  phone: optional(
    z
      .string()
      .trim()
      .max(20, "That phone number is too long")
      .regex(/^\+?[\d\s-]{6,}$/, "Use digits only, e.g. 01712-345678"),
  ),
  note: optional(z.string().trim().max(200, "Keep the note under 200 characters")),
});
export type ContactInput = z.infer<typeof contactSchema>;
