import { expect, it } from "vitest";

import { formatBrief } from "./format";

it("keeps amounts on a chart short", () => {
  expect([0.4, 5, 1049.6, 25_015, 99_999, 99_999.9, 120_000, 12_345_678].map(formatBrief)).toEqual([
    "<1", "5", "1,050", "25,015", "99,999", "1L", "1.2L", "123.5L",
  ]);
});
