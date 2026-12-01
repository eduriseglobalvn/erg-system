import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import SchoolAcademicYearsScreen from "@/features/lcms/school-management/screens/school-academic-years-screen";

const context = vi.hoisted(() => ({
  activateYear: vi.fn(),
  closeYear: vi.fn(),
  createYear: vi.fn(),
  updateYear: vi.fn(),
}));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({
    ...context,
    isLoading: false,
    isSaving: false,
    selectedSchool: { academicYears: [{ displayName: "2026–2027", endYear: 2027, id: "y1", startYear: 2026, status: "CURRENT", version: 3 }] },
  }),
}));
vi.mock("@/features/lcms/school-management/components/school-page-shell", () => ({
  SchoolPageShell: ({ action, children }: { action: React.ReactNode; children: React.ReactNode }) => <div>{action}{children}</div>,
}));

// The real picker is a sectioned field; the screen only needs a yyyy-MM-dd value in and out.
vi.mock("@mui/x-date-pickers/DatePicker", () => ({
  DatePicker: ({ format, label, onChange, value }: { format: string; label: string; onChange: (value: unknown) => void; value: { format: (f: string) => string } | null }) => (
    <input aria-label={label} data-format={format} onChange={(event) => onChange(event.target.value ? { format: () => event.target.value, isValid: () => true } : null)} value={value?.format("YYYY-MM-DD") ?? ""} />
  ),
}));

beforeEach(() => vi.clearAllMocks());

it("shows the current year as current and sets its start date", async () => {
  render(<SchoolAcademicYearsScreen />);
  // the backend status is CURRENT; it used to be compared with ACTIVE and shown as locked
  expect(screen.getByText("Hiện hành")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Kích hoạt" })).toBeNull();
  expect(screen.getByText(/Chưa đặt ngày bắt đầu/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Đặt ngày" }));
  expect(screen.getByLabelText("Ngày bắt đầu năm học").dataset.format).toBe("DD/MM/YYYY");
  fireEvent.change(screen.getByLabelText("Ngày bắt đầu năm học"), { target: { value: "2026-09-05" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu ngày" }));

  await waitFor(() => expect(context.updateYear).toHaveBeenCalledWith("y1", 3, { endsOn: undefined, startsOn: "2026-09-05" }));
});

it("creates a year with its dates and refuses an end before the start", async () => {
  render(<SchoolAcademicYearsScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Tạo năm học" }));
  fireEvent.change(screen.getByLabelText("Năm bắt đầu"), { target: { value: "2027" } });
  fireEvent.change(screen.getByLabelText("Ngày bắt đầu năm học"), { target: { value: "2027-09-05" } });
  fireEvent.change(screen.getByLabelText("Ngày kết thúc năm học"), { target: { value: "2027-09-01" } });
  const save = screen.getAllByRole("button", { name: "Tạo năm học" }).at(-1)!;
  expect(save).toBeDisabled();

  fireEvent.change(screen.getByLabelText("Ngày kết thúc năm học"), { target: { value: "2028-05-31" } });
  fireEvent.click(save);
  await waitFor(() => expect(context.createYear).toHaveBeenCalledWith({ activate: true, endsOn: "2028-05-31", startYear: 2027, startsOn: "2027-09-05" }));
});
