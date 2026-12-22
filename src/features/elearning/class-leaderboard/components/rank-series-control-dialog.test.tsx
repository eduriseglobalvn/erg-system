import { fireEvent, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { RankSeriesControlDialog } from "./rank-series-control-dialog";

const api = vi.hoisted(() => ({ control: vi.fn() }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({ ...(await original<object>()), controlRankSeries: api.control }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const control = { action: "CANCEL", studentId: "s1", name: "Học sinh A", wins: 1, losses: 0 } as const;
const open = (onClose = vi.fn()) => renderWithQuery(<RankSeriesControlDialog portal="lms" classId="c1" control={control} onClose={onClose} />);

beforeEach(() => vi.clearAllMocks());

describe("RankSeriesControlDialog", () => {
  it("needs a reason, then sends it with the series on screen", async () => {
    api.control.mockResolvedValue({});
    const onClose = vi.fn();
    open(onClose);
    const send = screen.getByRole("button", { name: "Huỷ chuỗi thăng hạng" }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    expect(screen.getByText("Chỉ giáo viên thấy lý do")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Lý do/), { target: { value: " nhập nhầm bài " } });
    fireEvent.click(send);
    await waitFor(() => expect(api.control).toHaveBeenCalledWith("lms", { classId: "c1", studentId: "s1", action: "CANCEL", reason: "nhập nhầm bài", expectedWins: 1, expectedLosses: 0 }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("on a 409 says the series changed, reloads and closes", async () => {
    api.control.mockRejectedValue(new ApiClientError("The series changed to 1-1; reload", "GRAPHQL_ERROR", 409));
    const onClose = vi.fn();
    open(onClose);
    fireEvent.change(screen.getByLabelText(/Lý do/), { target: { value: "lý do" } });
    fireEvent.click(screen.getByRole("button", { name: "Huỷ chuỗi thăng hạng" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Chuỗi vừa thay đổi, đã tải lại"));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
