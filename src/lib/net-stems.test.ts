import { describe, expect, it } from "vitest";

import { MOST_STEMS, netStems, shortName, type NetPerson } from "./net-stems";

const people = (...balances: number[]): NetPerson[] => balances.map((balance, i) => ({ id: `p${i}`, name: `Person${i}`, balance }));
const amounts = (list: NetPerson[]) => netStems(list).map((s) => s.balance);
const total = (list: { balance: number }[]) => Math.round(list.reduce((s, p) => s + p.balance, 0) * 100) / 100;

describe("netStems", () => {
  it("puts who owes you first, the biggest first on each side, and leaves out settled people", () => {
    expect(amounts(people(-600, 1200, 0, -1505, 300))).toEqual([1200, 300, -1505, -600]);
    expect(netStems([])).toEqual([]);
  });

  it("shows everyone while they fit", () => {
    const stems = netStems(people(5, 4, 3, 2, 1, -1, -2));
    expect(stems).toHaveLength(MOST_STEMS);
    expect(stems.some((s) => s.group)).toBe(false);
  });

  it("groups the small ones on each side", () => {
    const list = people(4200, 2600, 1100, 500, 400, 300, 150, 50, -3800, -2100, ...Array<number>(10).fill(-150), -400);
    const stems = netStems(list);
    expect(stems.map((s) => s.balance)).toEqual([4200, 2600, 1100, 1400, -3800, -2100, -1900]);
    expect(stems[3]).toMatchObject({ id: "more-get", label: "5 more", name: "5 more people", group: true });
    expect(stems[6]).toMatchObject({ id: "more-give", label: "11 more", group: true });
  });

  it("keeps the one person on a side, however small", () => {
    const stems = netStems(people(...Array<number>(20).fill(-500), 10));
    expect(stems).toHaveLength(MOST_STEMS);
    expect(stems[0]).toMatchObject({ balance: 10, group: false });
    expect(stems.at(-1)).toMatchObject({ label: "15 more", balance: -7500 });
  });

  it("never shows too many lines, never groups one person, and always adds up", () => {
    for (let get = 0; get <= 12; get++) {
      for (let give = 0; give <= 12; give++) {
        for (const size of [1, 50]) {
          const list = people(...Array.from({ length: get }, (_, i) => (i + 1) * size + 0.1), ...Array.from({ length: give }, (_, i) => -(i + 1) - 0.2));
          const stems = netStems(list);
          expect(stems).toHaveLength(Math.min(MOST_STEMS, get + give));
          expect(total(stems.filter((s) => s.balance > 0))).toBe(total(list.filter((p) => p.balance > 0)));
          expect(total(stems.filter((s) => s.balance < 0))).toBe(total(list.filter((p) => p.balance < 0)));
          expect(stems.some((s) => s.label === "1 more")).toBe(false);
        }
      }
    }
  });

  it("ignores rounding errors in a sum", () => {
    expect(netStems(people(0.1 + 0.2 - 0.3))).toEqual([]);
  });
});

describe("shortName", () => {
  it("is the first word, without a title", () => {
    expect(shortName("Shisir Vasta Store", [])).toBe("Shisir");
    expect(shortName("Md. Rahim Uddin", [])).toBe("Rahim");
    expect(shortName("Md", [])).toBe("Md");
  });

  it("adds an initial when two people share the word", () => {
    const names = ["Shofir Tea stall", "Shofir Mia", "Aziz"];
    expect(names.map((n) => shortName(n, names))).toEqual(["Shofir T", "Shofir M", "Aziz"]);
  });
});
