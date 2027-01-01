import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { validateAccessSearch } from "@/features/iam/lib/access-search";
import { expiryText, foldText, initialsOf, lastSeenText, matchesText } from "@/features/iam/lib/access-text";
import { dayFromNow, expiryError, expiryInstant, grantRequest, grantStepError, type GrantDraft } from "@/features/iam/lib/grant-draft";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import { blankProducts, comparisonRefs, diffRefs, enabledRefs, indexCatalog, rebaseRefs, sortedRefs, toggleRef } from "@/features/iam/lib/role-draft";
import { permissionsOf, requirementText, screenReach } from "@/features/iam/lib/screen-reach";
import { buildScreensCsv } from "@/features/iam/lib/screens-csv";
import { iamCatalog, iamFailure, iamRoleDetails, iamScreens } from "@/test/fixtures/iam-fixtures";

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date(2026, 11, 31, 2, 0)); });
afterEach(() => vi.useRealTimers());

describe("role switches", () => {
  test("toggling never touches the set it was given", () => {
    const refs = new Set(["a:view"]);
    expect([...toggleRef(refs, "a:view")]).toEqual([]);
    expect(sortedRefs(toggleRef(refs, "a:edit"))).toEqual(["a:edit", "a:view"]);
    expect([...refs]).toEqual(["a:view"]);
  });

  test("diff lists what was switched on and off", () => {
    expect(diffRefs(new Set(["a:1", "b:1"]), new Set(["b:1", "c:1"]))).toEqual({ added: ["c:1"], removed: ["a:1"] });
  });

  test("rebase keeps both the other person's edit and mine", () => {
    const mine = new Set(["a:1", "c:1"]); // from {a,b}: b off, c on
    expect(sortedRefs(rebaseRefs(new Set(["a:1", "b:1"]), mine, new Set(["a:1", "b:1", "d:1"])))).toEqual(["a:1", "c:1", "d:1"]);
  });

  test("a blank role has every switch of the catalog, all off, and nothing to compare with", () => {
    const products = blankProducts(iamCatalog);
    expect(products.reduce((total, product) => total + product.totalActions, 0)).toBe(7);
    expect(enabledRefs(products).size).toBe(0);
    expect(comparisonRefs({ ...iamRoleDetails[2], products })).toBeUndefined();
    expect(comparisonRefs(iamRoleDetails[1])?.has("lms.grade:write")).toBe(true);
  });

  test("the catalog index names switches, money and permissions; unknown names stay raw", () => {
    const index = indexCatalog(iamCatalog);
    expect(index.actionCount).toBe(7);
    expect(index.labelOf("lms.grade:finalize")).toBe("Điểm · Chốt");
    expect([...index.money]).toEqual(["ams.value:view"]);
    expect(index.permissionLabel("ams.finance")).toBe("Giá mua · Xem");
    expect(index.permissionLabel("nope.read")).toBe("nope.read");
  });
});

describe("what the switches open", () => {
  const index = indexCatalog(iamCatalog);
  const [grades] = iamScreens;
  const detail = { ...grades, code: "admin.detail", label: "Sổ điểm chi tiết", requires: [["lms.grade.read"], ["ams.read", "ams.finance"]] };
  const reach = (...held: string[]) => {
    const { open, short } = screenReach([grades, detail, iamScreens[1]], new Set(held), index);
    return { open: open.map((screen) => screen.code), short: short.map(({ need, screens }) => `${need}: ${screens.map((screen) => screen.code).join()}`) };
  };

  test("switches stand for the permissions the catalog gives them", () => {
    expect([...permissionsOf(iamCatalog, new Set(["lms.grade:view", "ams.value:view", "gone:view"]))].sort()).toEqual(["ams.finance", "lms.grade.read"]);
  });

  test("a screen opens when every group has one; one group short names the switch to add", () => {
    expect(reach("admin.workspace.access", "lms.grade.read")).toEqual({ open: ["admin.grades"], short: ["Tài sản · Xem: admin.detail"] });
    expect(reach("admin.workspace.access", "lms.grade.read", "ams.finance")).toEqual({ open: ["admin.grades", "admin.detail"], short: [] });
  });

  test("a portal the role does not enter is only a shortage when it enters none", () => {
    expect(reach("admin.workspace.access", "ams.read").short).toEqual([]);
    expect(reach("ams.read").short).toEqual(["ams.workspace.access: ams.dashboard"]);
  });

  test("the requirement reads as a sentence", () => {
    expect(requirementText(detail.requires, index)).toBe("«Điểm · Xem» và «Tài sản · Xem» hoặc «Giá mua · Xem»");
  });
});

describe("grant draft", () => {
  const draft: GrantDraft = { confirmExternalWrite: false, expiry: null, principal: { external: false, id: "u", name: "An", type: "USER" }, reason: " ", roleId: "r", scope: { id: null, label: "Tất cả", type: "TENANT" } };

  test("each step says what is missing", () => {
    const empty: GrantDraft = { confirmExternalWrite: false, expiry: undefined, reason: "" };
    expect([0, 1, 2, 3].map((step) => grantStepError(step, empty, ["TENANT"]))).toEqual([
      "Chọn một người hoặc một nhóm.", "Chọn một vai trò.", "Chọn nơi vai trò có hiệu lực.", "Chọn thời hạn.",
    ]);
    expect([0, 1, 2, 3].map((step) => grantStepError(step, draft, ["TENANT"]))).toEqual(["", "", "", ""]);
    expect(grantStepError(2, draft, ["SCHOOL"])).toContain("không cấp được");
  });

  test("an end date must be after today, in local time, and outsiders must have one", () => {
    expect(expiryError("2026-12-31", false)).toBe("Ngày hết hạn phải sau hôm nay.");
    expect(expiryError("2027-01-01", false)).toBe("");
    expect(expiryError("invalid", false)).toBe("Ngày hết hạn không hợp lệ.");
    expect(expiryError(null, true)).toContain("phải có ngày hết hạn");
    expect(dayFromNow(30)).toBe("2027-01-30");
  });

  test("the request leaves out what was not chosen and runs to the end of the last day", () => {
    expect(grantRequest(draft)).toEqual({ principalId: "u", principalType: "USER", roleId: "r", scopeType: "TENANT" });
    const full = grantRequest({ ...draft, confirmExternalWrite: true, expiry: "2027-01-30", reason: " thay ca ", scope: { id: "s", label: "Trường", type: "SCHOOL" } });
    expect(full).toMatchObject({ confirmExternalWrite: true, reason: "thay ca", scopeId: "s", scopeType: "SCHOOL" });
    expect(full.expiresAt).toBe(expiryInstant("2027-01-30"));
    expect(new Date(full.expiresAt!).getTime()).toBe(new Date(2027, 0, 30, 23, 59, 59).getTime());
  });
});

test("every error code of the contract and the backend has its own Vietnamese text, never the server's", () => {
  const codes = [
    "ROLE_LOCKED", "ROLE_VERSION_CONFLICT", "ROLE_IN_USE", "SCOPE_NOT_ALLOWED_FOR_ROLE", "SCOPE_NOT_FOUND", "EXPIRY_REQUIRED_FOR_EXTERNAL", "WRITE_ROLE_FOR_EXTERNAL",
    "GRANT_EXCEEDS_OWN_ACCESS", "EXCLUSIVE_ROLE_CONFLICT", "DUPLICATE_GRANT", "LAST_ADMIN",
    "ROLE_NOT_CUSTOM", "ROLE_NOT_BUILT_IN", "ROLE_LABEL_TAKEN", "UNKNOWN_ACTION", "SCOPE_TYPE_INVALID", "EXPIRY_IN_PAST", "SELF_GRANT_NOT_ALLOWED", "GRANT_NOT_EDITABLE", "GROUP_NAME_TAKEN",
  ];
  const fallback = iamErrorText(iamFailure("SOMETHING_ELSE", 500));
  const texts = codes.map((code) => iamErrorText(iamFailure(code)));
  expect(new Set([...texts, fallback]).size).toBe(codes.length + 1);
  expect(texts.join()).not.toContain("server text");
  expect(iamErrorText(iamFailure("FORBIDDEN", 403))).toBe("Bạn không có quyền thực hiện thao tác này.");
});

test("text helpers", () => {
  expect(foldText("Đào tạo")).toBe("dao tao");
  expect(matchesText("Kế toán", " ke TOAN ")).toBe(true);
  expect(initialsOf("Nguyễn Văn An")).toBe("NA");
  expect(initialsOf("  ")).toBe("?");
  expect(expiryText({ expiresAt: null })).toBe("không thời hạn");
  expect(lastSeenText(null)).toBe("Chưa đăng nhập");
  expect(lastSeenText(new Date(2026, 11, 31, 1, 12).toISOString())).toBe("Hôm nay 01:12");
  expect(lastSeenText(new Date(2026, 11, 30, 17, 5).toISOString())).toBe("Hôm qua 17:05");
});

test("a URL typed by hand cannot open an unknown tab or mode", () => {
  expect(validateAccessSearch({ id: "r1", mode: "hack", tab: "nope" })).toEqual({ id: "r1" });
  expect(validateAccessSearch({ mode: "edit", tab: "roles" })).toEqual({ mode: "edit", tab: "roles" });
});

test("the screens file opens in Excel with accents and cannot run a formula", () => {
  const csv = buildScreensCsv(iamScreens, indexCatalog(iamCatalog));
  expect(csv.startsWith("\uFEFFCổng,Nhóm,Màn hình")).toBe(true);
  const lines = csv.trim().split("\r\n");
  expect(lines).toHaveLength(5); // header, 2 screens, 1 button, 1 widget
  expect(lines[2]).toBe("Cổng quản trị,Trường & lớp,Bảng điểm lớp,/admin/grades,Nút,Chốt điểm,Điểm · Chốt,Chức danh Gốc");
  expect(lines[3]).toContain(`"'=Tổng quan ""tài sản"", lô mua"`);
});
