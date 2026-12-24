import { describe, expect, test } from "vitest";
import { employeeRoleLabel, employeeStatusView, scopeLabel, signInAfterUnlock, sortRolesByRank, summarize } from "@/features/employee-management/lib/employee-display";

describe("employee display mapping", () => {
  test("the plain user role reads in Vietnamese", () => {
    expect(employeeRoleLabel("user")).toBe("Người dùng");
    expect(employeeRoleLabel("USER")).toBe("Người dùng");
  });

  test("an invited account reads as waiting for activation", () => {
    expect(employeeStatusView("INVITED").label).toBe("Chờ kích hoạt");
  });

  test("maps every status to Vietnamese without leaking enum codes", () => {
    for (const status of ["ACTIVE", "PENDING", "INACTIVE", "BLOCKED", "BANNED", "UNKNOWN", "SOMETHING_NEW"]) {
      expect(employeeStatusView(status).label).not.toMatch(/^[A-Z_]+$/);
    }
    expect(employeeStatusView("ACTIVE")).toEqual({ label: "Đang hoạt động", tone: "success" });
  });

  test.each([
    [{ status: "ACTIVE" }, "ready"],
    [{ status: "INACTIVE" }, "blocked"],
    [{ status: "BLOCKED" }, "blocked"],
    [{ status: "BANNED" }, "blocked"],
    [{ status: "PENDING", provider: "local" }, "blocked"],
    [{ status: "PENDING", provider: "google" }, "unknown"],
    [{ status: "PENDING" }, "unknown"],
    [{ status: "INVITED", lifecycle: { mustChangePassword: true } }, "ready"],
    [{ status: "INVITED", lifecycle: { mustChangePassword: false } }, "unknown"],
    [{ status: "INVITED", lifecycle: {} }, "unknown"],
    [{ status: "INVITED" }, "unknown"],
    [{ status: "INVITED", lifecycle: null }, "unknown"],
    [{ status: "UNKNOWN" }, "unknown"],
  ])("sign-in after unlock for %j is %s", (user, expected) => {
    expect(signInAfterUnlock(user)).toBe(expected);
  });

  test("resolves school scopes to names and hides raw ids", () => {
    const schools = new Map([["abc", "THPT Lê Quý Đôn"]]);
    expect(scopeLabel("SCHOOL:abc", schools)).toBe("THPT Lê Quý Đôn");
    expect(scopeLabel("SCHOOL:unknown-uuid", schools)).toBe("Trường học");
    expect(scopeLabel("SYSTEM", schools)).toBe("Toàn hệ thống");
    expect(scopeLabel("WEIRD:1", schools)).toBe("Phạm vi khác");
  });

  test("the highest role comes first, unknown roles keep their order after it", () => {
    expect(sortRolesByRank(["ams.manager", "lms.instructor", "user", "system.super_admin"])).toEqual([
      "system.super_admin", "lms.instructor", "ams.manager", "user",
    ]);
  });

  test("summarize dedupes and counts the rest", () => {
    expect(summarize(["a", "a", "b", "c"])).toEqual({ first: "a", rest: 2, all: ["a", "b", "c"] });
    expect(summarize([]).first).toBeUndefined();
  });
});
