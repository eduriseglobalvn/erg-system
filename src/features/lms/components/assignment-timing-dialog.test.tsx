import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { AssignmentTimingDialog } from "./assignment-timing-dialog";

const mutateAsync = vi.hoisted(() => vi.fn().mockResolvedValue({}));
vi.mock("@/features/lms/api/lms-assignment-command-query", () => ({ useUpdateLmsAssignmentMutation: () => ({ isPending: false, mutateAsync }) }));

it("changes the open time, and refuses one after the deadline", async () => {
  const startAt = new Date(2026, 11, 8, 12, 41).toISOString();
  renderWithQuery(<AssignmentTimingDialog assignmentId="a1" dueAt={new Date(2026, 11, 15, 23, 59).toISOString()} startAt={startAt} onClose={vi.fn()} />);
  const field = screen.getByLabelText("Giờ mở bài");
  expect(field).toHaveValue("2026-12-08T12:41");
  fireEvent.change(field, { target: { value: "2026-12-20T08:00" } });
  expect(screen.getByRole("button", { name: "Lưu" })).toBeDisabled();
  fireEvent.change(field, { target: { value: "2026-12-08T00:41" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
  await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ assignmentId: "a1", startAt: new Date(2026, 11, 8, 0, 41).toISOString() })));
});
