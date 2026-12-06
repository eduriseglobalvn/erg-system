import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";
import type { StudentImportRow } from "@/features/lcms/school-management/types/school-management-types";

const addStudents = vi.fn();
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({ addStudents, selectedSchool: { id: "s1", name: "THCS Trương Công Định" } }),
}));

vi.mock("@/features/lcms/school-management/api/school-management-api", () => ({
  getStudentDefaultPassword: vi.fn(async () => "default-pw"),
}));

const row = (fullName: string, className: string): StudentImportRow => ({
  id: fullName, code: "", fullName, birthDate: "", grade: "6", className, guardianPhone: "", note: "", valid: true,
});

describe("useStudentImportWithAccounts", () => {
  it("asks for a login on every row and shows only the ones created now", async () => {
    addStudents.mockImplementation(async (rows: Array<{ account?: { username: string } }>) => [
      { studentCode: "HS-1", authUserId: "u1", username: rows[0]!.account!.username, replayed: false },
      // Already had an account: kept as is, so no password is handed out for it.
      { studentCode: "HS-2", authUserId: "u2", username: "old.login", replayed: true },
    ]);
    const { result } = renderHook(() => useStudentImportWithAccounts());

    let opened = false;
    await act(async () => {
      opened = await result.current.importStudents([row("Nguyễn Văn A", "6A1"), row("Trần Thị B", "6A2")], (item) => `id-${item.className}`);
    });

    const sent = addStudents.mock.calls[0]![0] as Array<{ account?: { username: string }; academicClassId?: string }>;
    expect(sent.map((item) => item.account?.username.startsWith("thcstcd."))).toEqual([true, true]);
    expect(sent.map((item) => item.academicClassId)).toEqual(["id-6A1", "id-6A2"]);
    expect(opened).toBe(true);
    // The password shown is the one the backend stored (its default), never the placeholder equal to the username.
    const shown = (result.current.credentialsDialog as { props: { result: { rows: Array<{ username: string; password: string }> } } }).props.result.rows;
    expect(shown).toEqual([expect.objectContaining({ code: "HS-1", username: sent[0]!.account!.username, password: "default-pw" })]);
  });

  it("sends the new classes with the students, so a failed import leaves no class behind", async () => {
    addStudents.mockResolvedValue([]);
    const { result } = renderHook(() => useStudentImportWithAccounts());
    const newClasses = [{ name: "6A9", grade: "6", academicYear: "2026-2027", status: "ACTIVE" }];
    await act(async () => {
      await result.current.importStudents([row("Nguyễn Văn A", "6A9")], undefined, newClasses as never);
    });
    expect(addStudents.mock.calls.at(-1)![1]).toBe(newClasses);
  });

  it("opens no dialog when every student already had a login", async () => {
    addStudents.mockResolvedValue([{ studentCode: "HS-2", authUserId: "u2", username: "old.login", replayed: true }]);
    const { result } = renderHook(() => useStudentImportWithAccounts());
    let opened = true;
    await act(async () => {
      opened = await result.current.importStudents([row("Trần Thị B", "6A2")]);
    });
    expect(opened).toBe(false);
    expect(result.current.credentialsDialog).toBeNull();
  });
});
