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
let loadError: Error | null = null;
const viewer = vi.hoisted(() => ({ readOnly: false }));

vi.mock("@/features/lcms/school-management/hooks/use-school-actions", () => ({ useSchoolActions: () => ({ canUpdate: !viewer.readOnly }) }));

vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({
  useSchoolManagementContext: () => ({ error: loadError, refetch, saveSchool, selectedSchool: school }),
}));

beforeEach(() => { saveSchool.mockClear(); school = located; loadError = null; refetch.mockClear(); viewer.readOnly = false; });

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

it("shows no form until the detail is read, so nothing typed can be wiped by it", () => {
  const { location: _location, ...listRow } = located;
  school = { ...listRow, address: "" } as typeof school;
  const view = render(<SchoolInformationStep />);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByText(/chưa có vị trí/)).toBeNull();
  expect(screen.getByRole("status", { name: "Đang tải thông tin trường" })).toBeInTheDocument();
  school = located;
  view.rerender(<SchoolInformationStep />);
  expect((screen.getByLabelText(/^Vĩ độ/) as HTMLInputElement).value).toBe("10.5");
});

it("offers to try again when the detail could not be read", () => {
  const { location: _location, ...listRow } = located;
  school = listRow as typeof school;
  loadError = new Error("down");
  renderStep();
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(refetch).toHaveBeenCalled();
});

const phone = () => fireEvent.change(screen.getByLabelText(/Điện thoại/), { target: { value: "0900" } });
const press = () => fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

it("says a taken name at the name field, not as a change made elsewhere", async () => {
  saveSchool.mockRejectedValueOnce(new ApiClientError("Tên trường đã tồn tại. Vui lòng nhập tên khác.", "SCHOOL_NAME_TAKEN", 409));
  renderStep();
  phone(); press();
  expect(await screen.findByText(/Tên trường đã tồn tại/)).toBeInTheDocument();
  expect(screen.getByLabelText(/Tên trường/)).toHaveFocus();
  expect(screen.queryByText(/ở nơi khác/)).toBeNull();
});

it("drops the changed-elsewhere warning on the next save", async () => {
  saveSchool.mockRejectedValueOnce(new ApiClientError("moved", "CONFLICT", 409, "SCHOOL_LOCATION_CHANGED"));
  renderStep();
  phone(); press();
  await screen.findByText(/ở nơi khác/);
  await waitFor(() => expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeEnabled());
  press();
  await waitFor(() => expect(saveSchool).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByText(/ở nơi khác/)).toBeNull());
});

it("puts a refusal of the server at its field and focuses it", async () => {
  saveSchool.mockRejectedValueOnce(new ApiClientError("swapped", "BAD_REQUEST", 400, "LOCATION_SWAPPED"));
  renderStep();
  phone(); press();
  expect(await screen.findByText(/nhập ngược/)).toBeInTheDocument();
  expect(screen.getByLabelText(/^Vĩ độ/)).toHaveFocus();
});

it("focuses the first wrong field on a try", () => {
  renderStep();
  fireEvent.change(screen.getByLabelText(/^Kinh độ/), { target: { value: "" } });
  press();
  expect(screen.getByLabelText(/^Kinh độ/)).toHaveFocus();
});

it("does not grey the save button for an empty name: it says what is missing", () => {
  renderStep();
  fireEvent.change(screen.getByLabelText(/Tên trường/), { target: { value: "" } });
  expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeEnabled();
  press();
  expect(screen.getByText("Nhập tên trường")).toBeInTheDocument();
  expect(screen.getByLabelText(/Tên trường/)).toHaveFocus();
  expect(saveSchool).not.toHaveBeenCalled();
});

it.each([[/^Vĩ độ/, "10,50"], [/^Địa chỉ/, "Số 1 "], [/Tên trường/, "Trường A "]])("sees no change in %s written another way", (label, value) => {
  const guard = renderStep();
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).toBeNull();
  expect(guard.current).toBeNull();
});

// Moving the point in the punch settings changes the location's revision, not the school's version.
it("takes a location moved elsewhere once the new data is read, at the same school version", () => {
  school = { ...located, location: { ...located.location, revision: "r1" } } as typeof school;
  const view = render(<SchoolInformationStep />);
  school = { ...located, location: { ...located.location, radiusM: 200, revision: "r2" } } as typeof school;
  view.rerender(<SchoolInformationStep />);
  expect((screen.getByLabelText("Bán kính (m)") as HTMLInputElement).value).toBe("200");
});

// The server answers 409 CONFLICT for its own rules too; those are not somebody else's change.
it.each(["School type cannot change while active classes exist.", "School has no current academic year."])("does not call «%s» a change made elsewhere", async (message) => {
  saveSchool.mockRejectedValueOnce(new ApiClientError(message, "CONFLICT", 409, "CONFLICT"));
  renderStep();
  phone(); press();
  await waitFor(() => expect(saveSchool).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeEnabled());
  expect(screen.queryByText(/ở nơi khác/)).toBeNull();
  expect(screen.queryByRole("button", { name: "Tải dữ liệu mới" })).toBeNull();
});

it("says so when the new data could not be read", async () => {
  saveSchool.mockRejectedValueOnce(new ApiClientError("moved", "CONFLICT", 409, "SCHOOL_LOCATION_CHANGED"));
  const view = render(<SchoolInformationStep />);
  phone(); press();
  await screen.findByText(/ở nơi khác/);
  loadError = new Error("down");
  view.rerender(<SchoolInformationStep />);
  expect(screen.getByText("Chưa tải được thông tin trường.")).toBeInTheDocument();
  expect((screen.getByLabelText(/Điện thoại/) as HTMLInputElement).value).toBe("0900");
});

it("lets a viewer read the school and its place, and change neither", () => {
  viewer.readOnly = true;
  school = { ...located, location: null };
  renderStep();
  for (const label of [/Tên trường/, /^Địa chỉ/, /^Vĩ độ/, /^Kinh độ/, /Điện thoại/]) expect(screen.getByLabelText(label)).toBeDisabled();
  expect(screen.getByLabelText("Bán kính (m)")).toBeDisabled();
  expect(screen.getByRole("slider")).toBeDisabled();
  expect(screen.queryByText(/chưa có vị trí/)).toBeNull();
});
