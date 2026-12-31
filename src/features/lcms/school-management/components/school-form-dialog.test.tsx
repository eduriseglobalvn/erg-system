import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { SchoolFormDialog } from "@/features/lcms/school-management/components/school-form-dialog";
import { ApiClientError } from "@/lib/api-client";

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const create = () => fireEvent.click(screen.getByRole("button", { name: "Tạo & thiết lập trường" }));
const fill = () => { type(/^Tên trường/, "THCS A"); type(/^Địa chỉ/, "12 Đường A"); type(/^Vĩ độ/, "10,73687"); type(/^Kinh độ/, "106.627142"); };
const show = (onSave = vi.fn()) => { const onClose = vi.fn(); render(<SchoolFormDialog onClose={onClose} onSave={onSave} />); return { onClose, onSave }; };

it("sends nothing while fields are missing, says which, and goes to the first", () => {
  const { onSave } = show();
  create();
  expect(onSave).not.toHaveBeenCalled();
  for (const message of ["Nhập tên trường", "Nhập địa chỉ", "Nhập vĩ độ", "Nhập kinh độ"]) expect(screen.getByText(message)).toBeInTheDocument();
  expect(screen.getByLabelText(/^Tên trường/)).toHaveFocus();
});

it("does not send a school that has a name but no location", () => {
  const { onSave } = show();
  type(/^Tên trường/, "THCS A");
  create();
  expect(onSave).not.toHaveBeenCalled();
});

it("sends the school and its location together", async () => {
  const { onClose, onSave } = show();
  fill();
  create();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: "THCS A", address: "12 Đường A", lat: "10,73687", lng: "106.627142", radiusM: "100" }));
});

it("stays open with what was typed when saving fails, and puts the server's refusal at its field", async () => {
  const { onClose } = show(vi.fn(async () => { throw new ApiClientError("Vị trí bị từ chối", "BAD_REQUEST", 400, "LOCATION_SWAPPED"); }));
  fill();
  create();
  expect(await screen.findByText("Vị trí bị từ chối")).toBeInTheDocument();
  expect(screen.getByText("Có thể bạn nhập ngược vĩ độ và kinh độ.")).toBeInTheDocument();
  expect(screen.getByLabelText(/^Địa chỉ/)).toHaveValue("12 Đường A");
  expect(onClose).not.toHaveBeenCalled();
});

it("says a taken name at the name field and keeps the dialog open", async () => {
  const { onClose } = show(vi.fn(async () => { throw new ApiClientError("Tên trường đã tồn tại. Vui lòng nhập tên khác.", "SCHOOL_NAME_TAKEN", 409); }));
  fill();
  create();
  expect(await screen.findByText(/Tên trường đã tồn tại/)).toBeInTheDocument();
  expect(screen.getAllByText(/Tên trường đã tồn tại/)).toHaveLength(1);
  expect(screen.getByLabelText(/^Tên trường/)).toHaveFocus();
  expect(onClose).not.toHaveBeenCalled();
});
