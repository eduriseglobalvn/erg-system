import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MyAccess } from "@/platform/auth/access/my-access-types";
import { centreAccess, moneyReaderAccess } from "@/test/fixtures/my-access-fixtures";

const state = vi.hoisted(() => ({ permissions: [] as string[], access: null as MyAccess | null }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({ session: { permissions: state.permissions } }),
}));
vi.mock("@/platform/auth/access/my-access-store", () => ({ isMyAccessPending: () => false, readMyAccess: () => state.access, subscribeMyAccess: () => () => undefined }));

import { useAmsAccess } from "./use-ams-access";

const access = () => renderHook(() => useAmsAccess()).result.current;
const allowed = () => Object.entries(access()).filter(([, value]) => value === true).map(([key]) => key).sort();

const MANAGE = [
  "canManageAssets", "canManageContracts", "canManageLabels", "canManageLots", "canManageMovements", "canManageSites",
  "canReportIncident", "canResolveIncident", "canRunAudit",
];
const DELETE = ["canDeleteAssets", "canDeleteContracts", "canDeleteSites"];

describe("useAmsAccess", () => {
  beforeEach(() => {
    state.permissions = [];
    state.access = null;
  });

  it("falls back to the older wide names while the server's answer is missing", () => {
    state.permissions = ["ams.read"];
    expect(allowed()).toEqual([]);
    state.permissions = ["ams.read", "ams.manage"];
    expect(allowed()).toEqual(MANAGE);
    state.permissions = ["ams.read", "ams.manage", "ams.delete", "ams.finance"];
    expect(allowed()).toEqual([...MANAGE, ...DELETE, "canCloseDepreciation", "canEditCost", "canSeeCost", "canSeeTotals"].sort());
  });

  it("gives everything to a wildcard", () => {
    state.permissions = ["*"];
    expect(Object.entries(access()).filter(([, value]) => value === false)).toEqual([]);
  });

  it("shows an accountant prices, depreciation and export, but nothing that changes an asset", () => {
    state.access = moneyReaderAccess;
    expect(allowed()).toEqual(["canCloseDepreciation", "canExportAssets", "canSeeCost", "canSeeTotals"]);
    expect(access().canOpen("/ams/depreciation")).toBe(true);
    expect(access().canOpen("/ams/lots/new")).toBe(false);
  });

  it("shows a centre manager assets without prices", () => {
    state.access = centreAccess;
    expect(allowed()).toEqual(["canReadRoles", "canReportIncident"]);
    expect(access().canOpen("/ams/assets")).toBe(true);
    expect(access().canOpen("/ams/depreciation")).toBe(false);
  });
});
