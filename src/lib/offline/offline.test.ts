import "fake-indexeddb/auto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allExpenses, categoryTotals, contactsWithBalances, ledgerTotals, netHistory, recentActivity, statement, type Snapshot } from "@/lib/data/derive";
import type { EntryInput } from "@/lib/validations/entry";
import { clearAll, putEntry, readCopy, readOutbox, writeCopy, type OutboxEntry } from "./db";
import { isCopyFresh, withOutbox } from "./merge";
import { ENTRIES_URL } from "./protocol";
import { addEntry, discardEntry, forgetEverything, onSync, setSession, sync, unsentAfterLastTry } from "./sync";

const USER = "user-1";
const at = (day: string, time = "06:00") => `2026-12-${day}T${time}:00.000Z`;
const contact = (id: string, name: string) => ({ id, user_id: USER, name, phone: null, note: null, archived: false, created_at: at("01") });
const category = (id: string, name: string) => ({ id, user_id: USER, name, color: null, icon: null, created_at: at("01") });
const ledger = (id: string, contact_id: string, type: "gave" | "got", amount: number, day: string) => ({
  id, user_id: USER, contact_id, type, amount, entry_date: `2026-12-${day}`, due_date: null, note: null, created_at: at(day),
});

/** Karim owes 300 (500 lent, 200 back). The shop is owed 450, for one credit purchase. Food: 450 + 50. */
const snapshot: Snapshot = {
  contacts: [contact("karim", "Karim"), contact("shop", "City Grocery")],
  ledgerEntries: [ledger("l1", "karim", "gave", 500, "10"), ledger("l2", "karim", "got", 200, "12"), ledger("l3", "shop", "got", 450, "14")],
  expenses: [
    { id: "e1", user_id: USER, category_id: "food", amount: 450, expense_date: "2026-12-14", payment_method: "credit", note: null, ledger_entry_id: "l3", created_at: at("14") },
    { id: "e2", user_id: USER, category_id: "food", amount: 50, expense_date: "2026-12-15", payment_method: "cash", note: "Tea", ledger_entry_id: null, created_at: at("15") },
  ],
  categories: [category("food", "Food"), category("other", "Other")],
};

const gave = (amount: number): EntryInput => ({ kind: "gave", amount, contactId: "shop", date: "2026-12-20" });
const credit: EntryInput = { kind: "credit", amount: 100, contactId: "shop", categoryId: "food", date: "2026-12-20" };
const expense: EntryInput = { kind: "expense", amount: 25, categoryId: "food", paymentMethod: "cash", date: "2026-12-20" };
const queued = (id: string, input: EntryInput, extra: Partial<OutboxEntry> = {}): OutboxEntry => ({
  id, input, userId: USER, createdAt: at("20"), state: "waiting", ...extra,
});
const balances = (s: Snapshot) => Object.fromEntries(contactsWithBalances(s).map((c) => [c.id, c.balance]));

describe("figures", () => {
  it("adds up balances, totals and statements", () => {
    expect(balances(snapshot)).toEqual({ karim: 300, shop: -450 });
    expect(ledgerTotals(snapshot)).toEqual({ receivable: 300, receivableCount: 1, payable: 450, payableCount: 1 });
    expect(statement(snapshot, "karim").map((r) => r.runningBalance)).toEqual([300, 500]);
    expect(categoryTotals(snapshot, "2026-12")).toMatchObject([{ total: 500, share: 1 }]);
    expect(netHistory(snapshot, "2026-12-15", 4).map((d) => d.net)).toEqual([300, 300, -150, -150]);
    // The credit purchase shows once, as its ledger entry.
    expect(recentActivity(snapshot).map((a) => (a.kind === "ledger" ? a.entry.id : a.expense.id))).toEqual(["e2", "l3", "l2", "l1"]);
  });
});

describe("withOutbox", () => {
  const merged = (...entries: OutboxEntry[]) => withOutbox({ snapshot, userId: USER }, entries);

  it("counts every kind of waiting entry", () => {
    const s = merged(queued("a", gave(150)), queued("b", credit), queued("c", expense));
    expect(balances(s)).toEqual({ karim: 300, shop: -400 });
    expect(categoryTotals(s, "2026-12")[0].total).toBe(625);
    expect(allExpenses(s).find((e) => e.ledger_entry_id === "b")).toMatchObject({ amount: 100, payment_method: "credit", waiting: true, creditFrom: { id: "shop" } });
    expect(statement(s, "shop").filter((r) => r.waiting)).toHaveLength(2);
  });

  it("counts a sent entry once, whether or not the copy has it", () => {
    expect(balances(merged(queued("a", gave(150), { state: "sent" }))).shop).toBe(-300);
    const has = { ...snapshot, ledgerEntries: [...snapshot.ledgerEntries, ledger("a", "shop", "gave", 150, "20")] };
    expect(balances(withOutbox({ snapshot: has, userId: USER }, [queued("a", gave(150), { state: "sent" })])).shop).toBe(-300);
  });

  it("leaves out refused entries and other people's", () => {
    expect(merged(queued("a", gave(150), { state: "rejected" }), queued("b", gave(9), { userId: "user-2" }))).toEqual(snapshot);
  });
});

it("hides a copy after 7 days, or when the clock was set back", () => {
  const now = Date.parse(at("20"));
  const day = 24 * 60 * 60 * 1000;
  expect([0, 6.9, 7.1, -0.5, -2].map((d) => isCopyFresh({ syncedAt: now - d * day }, now))).toEqual([true, true, false, true, false]);
});

describe("sync", () => {
  /** The server: what it has saved, and how it answers. */
  let saved: Map<string, number>;
  let posts: number;
  let answer: (id: string) => "saved" | "rejected" | "none";
  let online: boolean;
  let loseReply: boolean;

  beforeEach(async () => {
    saved = new Map();
    posts = 0;
    answer = () => "saved";
    online = true;
    loseReply = false;
    await clearAll();
    setSession({ userId: USER, keep: true });
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      if (!online) throw new TypeError("Failed to fetch");
      if (url !== ENTRIES_URL) return Response.json({ userId: USER, name: "Test", snapshot });
      posts++;
      const results = [];
      for (const { id, input } of JSON.parse(String(init?.body)).entries) {
        const status = answer(id);
        if (status === "none") break;
        if (status === "saved" && !saved.has(id)) saved.set(id, input.amount);
        results.push(status === "saved" ? { id, status } : { id, status, error: "That person no longer exists" });
      }
      if (loseReply) throw new TypeError("Failed to fetch");
      return Response.json({ results });
    });
  });
  afterEach(() => {
    setSession(null);
    vi.unstubAllGlobals();
  });

  it("sends a new entry at once and keeps it until the copy has caught up", async () => {
    expect(await addEntry("a", gave(10))).toEqual({ status: "saved" });
    expect(await readOutbox()).toMatchObject([{ id: "a", state: "sent" }]);
    await sync();
    expect(await readOutbox()).toEqual([]);
    expect(await readCopy()).toMatchObject({ userId: USER, name: "Test" });
  });

  it("keeps entries while offline and sends them in order later", async () => {
    online = false;
    expect(await addEntry("b", gave(1))).toEqual({ status: "waiting" });
    // Entries from the same millisecond have no order, but nobody types that fast.
    const added = Date.now();
    await vi.waitUntil(() => Date.now() > added, { interval: 1 });
    expect(await addEntry("a", gave(2))).toEqual({ status: "waiting" });
    online = true;
    const listener = vi.fn();
    const stop = onSync(listener);
    await sync();
    stop();
    expect([...saved.keys()]).toEqual(["b", "a"]);
    expect(listener).toHaveBeenCalledExactlyOnceWith("ok", 2);
    expect(await readOutbox()).toEqual([]);
  });

  it("sends again after a lost reply, with the same id", async () => {
    loseReply = true;
    expect(await addEntry("a", gave(10))).toEqual({ status: "waiting" });
    loseReply = false;
    await sync();
    expect(posts).toBe(2);
    expect([...saved]).toEqual([["a", 10]]);
  });

  it("gives a refused new entry back to the form, and keeps one that waited", async () => {
    answer = () => "rejected";
    expect(await addEntry("a", gave(10))).toEqual({ status: "rejected", error: "That person no longer exists" });
    expect(await readOutbox()).toEqual([]);
    await putEntry(queued("b", gave(5)));
    await sync();
    expect(await readOutbox()).toMatchObject([{ id: "b", state: "rejected" }]);
    await sync();
    expect(posts).toBe(2);
  });

  it("stops when the server stops halfway, without losing the rest", async () => {
    answer = (id) => (id === "b" ? "none" : "saved");
    await putEntry(queued("a", gave(1)));
    await putEntry(queued("b", gave(2)));
    await sync();
    expect(posts).toBe(1);
    expect((await readOutbox()).map((e) => [e.id, e.state])).toEqual([["a", "sent"], ["b", "waiting"]]);
  });

  it("sends more than one batch", async () => {
    for (let i = 0; i < 120; i++) await putEntry(queued(`id-${String(i).padStart(3, "0")}`, gave(1)));
    await sync();
    expect([saved.size, posts]).toEqual([120, 3]);
  });

  it("never sends someone else's entries", async () => {
    await putEntry(queued("a", gave(1), { userId: "user-2" }));
    await sync();
    expect(posts).toBe(0);
    expect(await readOutbox()).toHaveLength(1);
  });

  it("removes a waiting entry, but not one that was just sent", async () => {
    await putEntry(queued("a", gave(1)));
    await putEntry(queued("b", gave(1), { state: "sent" }));
    expect([await discardEntry("a"), await discardEntry("b")]).toEqual([true, false]);
    expect((await readOutbox()).map((e) => e.id)).toEqual(["b"]);
  });

  it("without “Keep me signed in”, stores no copy but still sends what was left", async () => {
    setSession({ userId: USER, keep: false });
    await putEntry(queued("a", gave(1)));
    await sync();
    expect(saved.has("a")).toBe(true);
    expect(await readCopy()).toBeNull();
  });

  it("says what signing out would lose, then erases everything", async () => {
    await writeCopy({ userId: USER, name: null, syncedAt: 1, snapshot }, []);
    online = false;
    await addEntry("a", gave(1));
    expect(await unsentAfterLastTry()).toBe(1);
    await forgetEverything();
    expect([await readCopy(), await readOutbox()]).toEqual([null, []]);
  });

  it("a sync that ends after signing out can't put the copy back", async () => {
    const { promise, resolve } = Promise.withResolvers<Response>();
    const fetched = vi.fn(() => promise);
    vi.stubGlobal("fetch", fetched);
    const running = sync();
    await vi.waitUntil(() => fetched.mock.calls.length > 0, { interval: 1 });
    await forgetEverything();
    resolve(Response.json({ userId: USER, name: "Test", snapshot }));
    await running;
    expect(await readCopy()).toBeNull();
  });
});
