import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import dayjs from "dayjs";
import { beforeEach, expect, it, vi } from "vitest";

import { AssignmentTimingDialog } from "./assignment-timing-dialog";

const mutateAsync = vi.hoisted(() => vi.fn().mockResolvedValue({}));
vi.mock("@/features/lms/api/lms-assignment-command-query", () => ({ useUpdateLmsAssignmentMutation: () => ({ isPending: false, mutateAsync }) }));
beforeEach(() => mutateAsync.mockClear());

const at = (day: number, hour: number, minute: number) => new Date(2027, 11, day, hour, minute).toISOString();
const due = at(15, 23, 59);
const props = { assignmentId: "a1", dueAt: due, startAt: at(1, 7, 0), onClose: vi.fn(), testing: true };
const save = () => screen.getByRole("button", { name: "Lưu" });
const minutesBox = () => screen.getByRole("textbox", { name: "Thời gian làm bài" });
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
async function saved() {
  fireEvent.click(save());
  await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
  return mutateAsync.mock.calls[0][0];
}

it("changes the open time, and refuses one after the deadline", async () => {
  render(<AssignmentTimingDialog {...props} />);
  const field = screen.getByDisplayValue("01/12/2027 07:00"); // 24h whatever the browser's language
  type(field, "20/12/2027 08:00");
  expect(save()).toBeDisabled();
  screen.getByText("Giờ mở phải trước hạn nộp.");
  type(field, "01/12/2027 00:41");
  expect(await saved()).toEqual({ assignmentId: "a1", dueAt: null, startAt: at(1, 0, 41), maxDurationMinutes: null });
});

it("moves only the hour of the deadline", async () => {
  render(<AssignmentTimingDialog {...props} maxDurationMinutes={45} />);
  expect(save()).toBeDisabled();
  type(screen.getByDisplayValue("15/12/2027 23:59"), "15/12/2027 22:00");
  expect(await saved()).toEqual({ assignmentId: "a1", dueAt: at(15, 22, 0), startAt: null, maxDurationMinutes: null });
});

it("reopens an assignment that ended earlier today", async () => {
  const today = dayjs().startOf("day");
  render(<AssignmentTimingDialog {...props} dueAt={today.add(1, "minute").toISOString()} startAt={null} />);
  type(screen.getByDisplayValue(today.add(1, "minute").format("DD/MM/YYYY HH:mm")), today.format("DD/MM/YYYY") + " 23:58");
  expect((await saved()).dueAt).toBe(today.hour(23).minute(58).toISOString());
});

it("says a deadline cannot be emptied, instead of saving without it", () => {
  render(<AssignmentTimingDialog {...props} />);
  type(screen.getByDisplayValue("15/12/2027 23:59"), "");
  type(minutesBox(), "30");
  screen.getByText("Không bỏ được hạn nộp. Chọn ngày giờ khác.");
  expect(save()).toBeDisabled();
});

it("says an opening time cannot be emptied, instead of saving without it", () => {
  render(<AssignmentTimingDialog {...props} />);
  type(screen.getByDisplayValue("01/12/2027 07:00"), "");
  type(minutesBox(), "30");
  screen.getByText("Không bỏ được giờ mở. Chọn ngày giờ khác.");
  expect(save()).toBeDisabled();
});

it("saves an assignment that never had an opening time", async () => {
  render(<AssignmentTimingDialog {...props} startAt={null} />);
  type(minutesBox(), "30");
  expect(await saved()).toEqual({ assignmentId: "a1", dueAt: null, startAt: null, maxDurationMinutes: 30 });
});

it("shows the minutes in force and sends only a new number", async () => {
  render(<AssignmentTimingDialog {...props} maxDurationMinutes={45} />);
  expect(minutesBox()).toHaveValue("45");
  expect(save()).toBeDisabled();
  type(minutesBox(), "60");
  expect(await saved()).toEqual({ assignmentId: "a1", dueAt: null, startAt: null, maxDurationMinutes: 60 });
});

it.each(["-1", "1.5", "241", "abc", ""])("refuses minutes %j and says why at the field", (value) => {
  render(<AssignmentTimingDialog {...props} maxDurationMinutes={45} />);
  type(minutesBox(), value);
  expect(minutesBox()).toHaveAccessibleDescription(/0 đến 240|Nhập 0/);
  expect(minutesBox()).toBeInvalid();
  expect(save()).toBeDisabled();
});

it.each([null, 0])("says the quiz's own time applies when the assignment sets %j minutes", (minutes) => {
  render(<AssignmentTimingDialog {...props} maxDurationMinutes={minutes} />);
  expect(minutesBox()).toHaveValue("");
  expect(minutesBox()).toHaveAccessibleDescription(/đang tính theo thời gian của đề/);
  type(minutesBox(), "0");
  expect(save()).toBeDisabled();
});

it("warns about hidden results only when the deadline moves later", () => {
  render(<AssignmentTimingDialog {...props} resultsAtRisk />);
  const field = screen.getByDisplayValue("15/12/2027 23:59");
  const warning = () => screen.queryByText(/kết quả đã công bố sẽ ẩn lại/i);
  type(field, "14/12/2027 23:59");
  expect(warning()).toBeNull();
  type(field, "16/12/2027 23:59");
  expect(warning()).not.toBeNull();
  expect(save()).toBeEnabled();
});

it("keeps typed values, and follows untouched ones, when the page refreshes behind it", async () => {
  const view = render(<AssignmentTimingDialog assignmentId="a1" onClose={vi.fn()} />);
  type(minutesBox(), "30");
  view.rerender(<AssignmentTimingDialog {...props} maxDurationMinutes={45} />);
  expect(minutesBox()).toHaveValue("30");
  screen.getByDisplayValue("15/12/2027 23:59");
  expect(await saved()).toEqual({ assignmentId: "a1", dueAt: null, startAt: null, maxDurationMinutes: 30 });
});

it("sends 0 when the minutes in force could not be read", async () => {
  render(<AssignmentTimingDialog {...props} />);
  type(minutesBox(), "0");
  expect((await saved()).maxDurationMinutes).toBe(0);
});

it("says practice without own minutes has no time limit, and a test uses the quiz's (#697)", () => {
  const view = render(<AssignmentTimingDialog {...props} testing={false} maxDurationMinutes={null} />);
  screen.getByText("Bài này chưa đặt số phút riêng: đang không giới hạn thời gian.");
  view.rerender(<AssignmentTimingDialog {...props} testing={false} maxDurationMinutes={45} />);
  screen.getByText("Nhập 0: bỏ số phút riêng, không giới hạn thời gian.");
  view.rerender(<AssignmentTimingDialog {...props} maxDurationMinutes={null} />);
  screen.getByText("Bài này chưa đặt số phút riêng: đang tính theo thời gian của đề.");
});
