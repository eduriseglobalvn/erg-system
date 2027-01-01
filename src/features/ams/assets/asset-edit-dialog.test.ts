import { describe, expect, it } from "vitest";

import type { AmsAsset } from "@/features/ams/api/ams-types";

import { assetPatch, statusChoices, type AssetEditValues } from "./asset-edit-dialog";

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

describe("assetPatch", () => {
  const asset = {
    model: "Dell 3020", serial: "SN1", status: "in_stock", warrantyUntil: "2027-06-30", note: null, ownerUserId: null,
    ownerUserName: null, cost: 12000000, depreciationMonths: 60, purchaseDate: "2026-01-10", acceptanceDate: "2026-02-01",
  } as AmsAsset;
  const same: AssetEditValues = {
    model: "Dell 3020", serial: "SN1", status: "in_stock", warrantyUntil: "2027-06-30", note: "", holder: null,
    cost: 12000000, months: 60, purchaseDate: "2026-01-10", acceptanceDate: "2026-02-01",
  };

  it("sends nothing when nothing changed", () => {
    expect(assetPatch(asset, same, true)).toEqual({});
  });

  it("names emptied dates in clear instead of leaving them out", () => {
    expect(assetPatch(asset, { ...same, warrantyUntil: "", purchaseDate: "", acceptanceDate: "" }, true)).toEqual({
      clear: ["warrantyUntil", "purchaseDate", "acceptanceDate"],
    });
  });

  it("leaves money fields alone without the right to edit them", () => {
    expect(assetPatch(asset, { ...same, warrantyUntil: "", cost: null, purchaseDate: "" }, false)).toEqual({ clear: ["warrantyUntil"] });
  });
});
