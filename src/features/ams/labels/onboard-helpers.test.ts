import { describe, expect, it } from "vitest";

import { detectDuplicateSerials, openingDepreciation, parsePastedAssetRows } from "./onboard-helpers";

describe("parsePastedAssetRows", () => {
  it("parses tab separated Excel rows, skipping blanks and a header line", () => {
    const text = "Model\tSerial\tGiá\tVị trí\nHP ProDesk 400 G9\t4CE3251K7B\t12.150.000\t1\n\nHP ProDesk 400 G9\t\t\t2\r\nEpson EB-X51\tX4HF\t13400000";
    expect(parsePastedAssetRows(text)).toEqual([
      { model: "HP ProDesk 400 G9", serial: "4CE3251K7B", cost: 12150000, seatNo: 1 },
      { model: "HP ProDesk 400 G9", serial: null, cost: null, seatNo: 2 },
      { model: "Epson EB-X51", serial: "X4HF", cost: 13400000, seatNo: null },
    ]);
  });

  it("returns nothing for empty input", () => {
    expect(parsePastedAssetRows("  \n ")).toEqual([]);
  });
});

describe("detectDuplicateSerials", () => {
  it("maps each repeated serial (case-insensitive) to the first row that used it", () => {
    const rows = [
      { model: "a", serial: "SN1", cost: null, seatNo: null },
      { model: "b", serial: null, cost: null, seatNo: null },
      { model: "c", serial: "sn1", cost: null, seatNo: null },
      { model: "d", serial: "SN2", cost: null, seatNo: null },
    ];
    expect([...detectDuplicateSerials(rows)]).toEqual([[2, 0]]);
  });
});

describe("openingDepreciation", () => {
  const base = { cost: 12_150_000, months: 36, handoverDate: "2025-08-25", asOf: "2026-11-30" };
  it("is straight-line from the month after handover to the as-of month", () => {
    expect(openingDepreciation(base)).toEqual({ accumulated: 5_062_500, bookValue: 7_087_500 });
  });
  it("book value is 0 once all months have elapsed", () => {
    expect(openingDepreciation({ ...base, handoverDate: "2020-01-10" })).toEqual({ accumulated: 12_150_000, bookValue: 0 });
  });
  it("accumulates nothing when handover is after as-of", () => {
    expect(openingDepreciation({ ...base, handoverDate: "2027-01-05" })).toEqual({ accumulated: 0, bookValue: 12_150_000 });
  });
});
