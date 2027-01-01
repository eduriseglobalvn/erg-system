import { describe, expect, it } from "vitest";

import { statusChoices } from "./asset-edit-dialog";

describe("statusChoices", () => {
  it("never offers to put a machine that sits at a school back in stock by hand", () => {
    expect(statusChoices({ status: "deployed", schoolId: "s1" })).toEqual(["deployed", "in_repair", "lost", "retired"]);
  });

  it("lets a repaired or found machine go back to where it was", () => {
    expect(statusChoices({ status: "in_repair", schoolId: "s1" })).toContain("deployed");
    expect(statusChoices({ status: "in_repair", schoolId: null })).toContain("in_stock");
    expect(statusChoices({ status: "lost", schoolId: null })).toEqual(["lost", "in_stock", "retired"]);
  });

  it("leaves a lent machine to the return slip", () => {
    expect(statusChoices({ status: "lent", schoolId: null })).toEqual(["lent", "lost", "retired"]);
  });
});
