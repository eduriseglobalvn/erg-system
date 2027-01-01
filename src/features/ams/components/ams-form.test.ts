import { describe, expect, it } from "vitest";

import { contractInput } from "@/features/ams/schools/contract-dialog";
import type { AmsContract } from "@/features/ams/api/ams-types";

import { parseCount, parseVnd } from "./ams-form";

describe("parseVnd", () => {
  it("reads plain digits and thousands written with dots, commas or spaces", () => {
    expect(parseVnd("12000000")).toBe(12000000);
    expect(parseVnd("12.000.000")).toBe(12000000);
    expect(parseVnd("12,000,000 đ")).toBe(12000000);
    expect(parseVnd("6 500 000")).toBe(6500000);
    expect(parseVnd("  ")).toBeNull();
  });

  it("refuses a comma or dot used as a decimal mark instead of dropping it", () => {
    expect(parseVnd("12,5")).toBeNaN();
    expect(parseVnd("1.5")).toBeNaN();
    expect(parseVnd("12tr")).toBeNaN();
  });
});

describe("parseCount", () => {
  it("takes plain digits in the range only", () => {
    expect(parseCount("40", 0, 500)).toBe(40);
    expect(parseCount("", 0, 500)).toBeNull();
    expect(parseCount("0x1F", 0, 500)).toBeNaN();
    expect(parseCount("1e1", 0, 500)).toBeNaN();
    expect(parseCount("501", 0, 500)).toBeNaN();
  });
});

describe("contractInput", () => {
  const contract = { id: "c1", endDate: "2027-01-31", monthlyFee: 6500000 } as AmsContract;
  const form = { startDate: "2026-02-01", endDate: "2027-01-31", status: "active" as const, fee: 6500000 };

  it("names an emptied end date or fee in clear, since leaving it out keeps the old value", () => {
    expect(contractInput(contract, { ...form, endDate: "", fee: null }, true)).toEqual({
      startDate: "2026-02-01", status: "active", clear: ["endDate", "monthlyFee"],
    });
  });

  it("does not touch the fee without the right to edit money, and clears nothing on a new contract", () => {
    expect(contractInput(contract, { ...form, fee: null }, false).clear).toBeUndefined();
    expect(contractInput(null, { ...form, endDate: "", fee: null }, true).clear).toBeUndefined();
  });
});
