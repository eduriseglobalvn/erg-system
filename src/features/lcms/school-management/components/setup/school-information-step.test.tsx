import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client";

import { SchoolInformationStep, type SchoolStepLeaveGuard } from "@/features/lcms/school-management/components/setup/school-information-step";

const saveSchool = vi.fn(async () => "s1");
const refetch = vi.fn();
const located = {
  id: "s1", name: "Trường A", district: "", principal: "", contactPhone: "", contactEmail: "",
  academicYear: "2026–2027", schoolType: "primary", status: "active", classes: [], students: [],
  address: "Số 1", location: { siteId: "x", lat: 10.5, lng: 106.5, radiusM: 100 },
};
let school: Omit<typeof located, "location"> & { location: typeof located.location | null } = located;

vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({ refetch, saveSchool, selectedSchool: school }),
}));

beforeEach(() => { saveSchool.mockClear(); school = located; });

function renderStep() {
  const guard: { current: SchoolStepLeaveGuard | null } = { current: null };
  render(<SchoolInformationStep onLeaveGuard={(next) => { guard.current = next; }} />);
  return guard;
}

it("leaves freely when nothing changed", () => {
  const guard = renderStep();
  expect(guard.current).toBeNull();
  expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).toBeNull();
});

it("saves from the header button once something changed, and undoes from the one beside it", async () => {
  renderStep();
  fireEvent.change(screen.getByLabelText(/Địa chỉ/), { target: { value: "1 Lê Lợi" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  await waitFor(() => expect(saveSchool).toHaveBeenCalledWith(expect.objectContaining({ address: "1 Lê Lợi" }), "s1", { conflictShownHere: true }));

  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  expect((screen.getByLabelText(/Địa chỉ/) as HTMLInputElement).value).toBe("Số 1");
  expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).toBeNull();
});

it("asks before leaving with changes and saves on confirm", async () => {
  const guard = renderStep();
  fireEvent.change(screen.getByLabelText(/Địa chỉ/), { target: { value: "1 Lê Lợi" } });
  const go = vi.fn();
  guard.current!(go);
  fireEvent.click(await screen.findByRole("button", { name: "Xác nhận lưu" }));
  await waitFor(() => expect(go).toHaveBeenCalled());
  expect(saveSchool).toHaveBeenCalledWith(expect.objectContaining({ address: "1 Lê Lợi" }), "s1", { conflictShownHere: true });
});

it("undoes the changes on cancel and still moves on", async () => {
  const guard = renderStep();
  fireEvent.change(screen.getByLabelText(/Địa chỉ/), { target: { value: "1 Lê Lợi" } });
  const go = vi.fn();
  guard.current!(go);
  fireEvent.click(await screen.findByRole("button", { name: "Hủy bỏ" }));
  expect(go).toHaveBeenCalled();
  expect(saveSchool).not.toHaveBeenCalled();
  expect((screen.getByLabelText(/Địa chỉ/) as HTMLInputElement).value).toBe("Số 1");
});

it("cannot save a blank school name", async () => {
  const guard = renderStep();
  fireEvent.change(screen.getByLabelText(/Tên trường/), { target: { value: "  " } });
  guard.current!(vi.fn());
  expect((await screen.findByRole("button", { name: "Xác nhận lưu" }) as HTMLButtonElement).disabled).toBe(true);
});

it("warns before saving that an old school needs a location, and will not save without it", () => {
  school = { ...located, address: "", location: null };
  renderStep();
  expect(screen.getByText(/Trường này chưa có vị trí/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/Điện thoại/), { target: { value: "0900" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  expect(saveSchool).not.toHaveBeenCalled();
  expect(screen.getByText("Nhập vĩ độ")).toBeInTheDocument();
});

it("cannot confirm a leave with a wrong location", async () => {
  const guard = renderStep();
  fireEvent.change(screen.getByLabelText(/^Vĩ độ/), { target: { value: "106" } });
  guard.current!(vi.fn());
  expect((await screen.findByRole("button", { name: "Xác nhận lưu" }) as HTMLButtonElement).disabled).toBe(true);
});

it("keeps what was typed when the school changed elsewhere meanwhile, and offers the new data", async () => {
  saveSchool.mockRejectedValueOnce(new ApiClientError("School profile has been updated by another request.", "CONFLICT", 409, "CONFLICT"));
  renderStep();
  fireEvent.change(screen.getByLabelText(/Điện thoại/), { target: { value: "0900" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  expect(await screen.findByText(/vừa được đổi ở nơi khác/)).toBeInTheDocument();
  expect((screen.getByLabelText(/Điện thoại/) as HTMLInputElement).value).toBe("0900");
  expect(refetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Tải dữ liệu mới" }));
  expect(refetch).toHaveBeenCalled();
});

it("takes the values of the school's detail when it arrives after the list row, at the same version", () => {
  const { location: _location, ...listRow } = located;
  school = { ...listRow, address: "" } as typeof school;
  const view = render(<SchoolInformationStep />);
  school = located;
  view.rerender(<SchoolInformationStep />);
  expect((screen.getByLabelText(/^Địa chỉ/) as HTMLInputElement).value).toBe("Số 1");
  expect((screen.getByLabelText(/^Vĩ độ/) as HTMLInputElement).value).toBe("10.5");
});

// Moving the point in the punch settings changes the location's revision, not the school's version.
it("takes a location moved elsewhere once the new data is read, at the same school version", () => {
  school = { ...located, location: { ...located.location, revision: "r1" } } as typeof school;
  const view = render(<SchoolInformationStep />);
  school = { ...located, location: { ...located.location, radiusM: 200, revision: "r2" } } as typeof school;
  view.rerender(<SchoolInformationStep />);
  expect((screen.getByLabelText("Bán kính (m)") as HTMLInputElement).value).toBe("200");
});
