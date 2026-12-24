import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { SchoolAcademicYearPanel } from "@/features/lcms/school-management/components/school-academic-year-panel";

const context = vi.hoisted(() => ({
  activateYear: vi.fn(),
  closeYear: vi.fn(),
  createYear: vi.fn(),
  updateYear: vi.fn(),
}));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({
    ...context,
    isSaving: false,
    selectedSchool: { academicYears: [
      { displayName: "2026–2027", endYear: 2027, id: "y1", startYear: 2026, status: "CURRENT", version: 3 },
      { displayName: "2025–2026", endYear: 2026, endsOn: "2026-05-31", id: "y0", startYear: 2025, startsOn: "2025-09-05", status: "CLOSED", version: 1 },
    ] },
  }),
}));

// The real picker is a sectioned field; the panel only needs a yyyy-MM-dd value in and out.
vi.mock("@mui/x-date-pickers/DatePicker", () => ({
  DatePicker: ({ format, label, onChange, value }: { format: string; label: string; onChange: (value: unknown) => void; value: { format: (f: string) => string } | null }) => (
    <input aria-label={label} data-format={format} onChange={(event) => onChange(event.target.value ? { format: () => event.target.value, isValid: () => true } : null)} value={value?.format("YYYY-MM-DD") ?? ""} />
  ),
}));

beforeEach(() => vi.clearAllMocks());

it("sets the dates of the school's current year", async () => {
  render(<SchoolAcademicYearPanel />);
  expect(screen.getByText("Năm học 2026–2027")).toBeInTheDocument();
  expect(screen.getByRole("list", { name: "Năm học khác" }).textContent).toBe("2025–2026 · 05/09/2025 — 31/05/2026 · Đã khóa");
  expect(screen.getByRole("button", { name: "Lưu ngày" })).toBeDisabled();

  expect(screen.getByLabelText("Ngày bắt đầu năm học").dataset.format).toBe("DD/MM/YYYY");
  fireEvent.change(screen.getByLabelText("Ngày bắt đầu năm học"), { target: { value: "2026-09-05" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu ngày" }));

  await waitFor(() => expect(context.updateYear).toHaveBeenCalledWith("y1", 3, { endsOn: undefined, startsOn: "2026-09-05" }));
});

it("moves to the next year with its own dates and refuses an end before the start", async () => {
  render(<SchoolAcademicYearPanel />);
  fireEvent.click(screen.getByRole("button", { name: "Sang năm học mới" }));
  const dialog = screen.getByRole("dialog");
  expect(screen.getByLabelText("Năm bắt đầu")).toHaveValue(2027);
  const [start, end] = [...dialog.querySelectorAll("input[aria-label^='Ngày']")] as HTMLInputElement[];
  fireEvent.change(start, { target: { value: "2027-09-05" } });
  fireEvent.change(end, { target: { value: "2027-09-01" } });
  const save = screen.getAllByRole("button", { name: "Sang năm học mới" }).at(-1)!;
  expect(save).toBeDisabled();

  fireEvent.change(end, { target: { value: "2028-05-31" } });
  fireEvent.click(save);
  await waitFor(() => expect(context.createYear).toHaveBeenCalledWith({ activate: true, endsOn: "2028-05-31", startYear: 2027, startsOn: "2027-09-05" }));
});

it("locks the year only after a confirmation", async () => {
  context.closeYear.mockResolvedValue(undefined);
  render(<SchoolAcademicYearPanel />);
  fireEvent.click(screen.getByRole("button", { name: "Khóa năm học" }));
  expect(context.closeYear).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole("button", { name: "Khóa năm học" }).at(-1)!);
  await waitFor(() => expect(context.closeYear).toHaveBeenCalledWith("y1", 3));
});
