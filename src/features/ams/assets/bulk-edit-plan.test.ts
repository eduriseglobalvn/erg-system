import { describe, expect, it } from "vitest";

import { amsAssets } from "@/test/fixtures/ams-fixtures";
import { buildPlan, describeChanges, draftToChanges } from "./bulk-edit-plan";

describe("bulk edit plan", () => {
  it("only ticked, filled fields become changes", () => {
    const r = draftToChanges({ on: { ownership: true, note: false }, values: { ownership: "rental", note: "x" } });
    expect(r).toEqual({ changes: { ownership: "rental" }, incomplete: false });
  });

  it("is incomplete when nothing is ticked, a ticked field is empty, or a number is not positive", () => {
    expect(draftToChanges({ on: {}, values: {} }).incomplete).toBe(true);
    expect(draftToChanges({ on: { note: true }, values: {} }).incomplete).toBe(true);
    expect(draftToChanges({ on: { cost: true }, values: { cost: "-5" } }).incomplete).toBe(true);
  });

  it("never offers location fields", () => {
    const keys = JSON.stringify(draftToChanges({ on: { ownership: true }, values: { ownership: "rental" } }));
    expect(keys).not.toMatch(/school|room|seat/i);
  });

  it("skips repairing, retired, lost and sold assets with a reason", () => {
    const base = amsAssets[0];
    const plan = buildPlan([base, { ...base, id: "x", status: "in_repair" }, { ...base, id: "y", ownership: "sold" }]);
    expect(plan.changeable).toHaveLength(1);
    expect(plan.skipped.map((s) => s.reason)).toEqual(["Đang sửa chữa", "Đã bán"]);
  });

  it("describes before and after", () => {
    const a = { ...amsAssets[0], ownership: "unassigned" as const };
    expect(describeChanges(a, { ownership: "rental" }, (id) => id)).toEqual(["Hình thức: Chưa phân loại → Cho thuê"]);
  });
});
