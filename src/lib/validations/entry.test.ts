import { describe, expect, it } from "vitest";

import { entryErrors, entrySchema } from "./entry";

const rest = { date: "2026-12-31", note: "" };
const errorsFor = (entry: object) => entryErrors(entrySchema.safeParse({ ...rest, ...entry }).error);

describe("entryErrors", () => {
  it("names every missing field at once, in the order of the form", () => {
    const errors = errorsFor({ kind: "credit", amount: undefined, contactId: "", categoryId: "" });
    expect(Object.entries(errors)).toEqual([
      ["amount", "Enter an amount"],
      ["contactId", "Pick the shop or person"],
      ["categoryId", "Pick a category"],
    ]);
  });

  it("tells an amount of 0 from an empty one", () => {
    const expense = { kind: "expense", categoryId: "c1", paymentMethod: "cash" };
    expect(errorsFor({ ...expense, amount: undefined })).toEqual({ amount: "Enter an amount" });
    expect(errorsFor({ ...expense, amount: "0" })).toEqual({ amount: "Amount must be more than 0" });
  });

  it("asks who the money went to or came from", () => {
    expect(errorsFor({ kind: "gave", amount: "50", contactId: "" })).toEqual({ contactId: "Pick a person" });
    expect(errorsFor({ kind: "got", amount: "50", contactId: "" })).toEqual({ contactId: "Pick a person" });
  });

  it("finds nothing wrong with a complete entry", () => {
    expect(errorsFor({ kind: "expense", amount: "50", categoryId: "c1", paymentMethod: "cash" })).toEqual({});
  });
});
