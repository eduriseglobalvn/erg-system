import { describe, expect, it } from "vitest";

import { lotTotals, validLines } from "./lot-totals";

const line = (quantity: number, unitCost: number | null, model = "M") => ({ categoryId: "cat-pc", model, quantity, unitCost, warrantyMonths: 36 });

describe("lotTotals", () => {
  it("sums quantity and money for 6+ digit prices", () => {
    expect(lotTotals([line(40, 11_900_000), line(1, 13_400_000)])).toEqual({ assets: 41, total: 489_400_000 });
  });
  it("has no total without prices and ignores negative quantity", () => {
    expect(lotTotals([line(2, null), line(-3, null)])).toEqual({ assets: 2, total: null });
  });
  it("keeps only complete lines", () => {
    expect(validLines([line(1, 1, " "), line(0, 1), line(1, 1)])).toHaveLength(1);
  });
});
