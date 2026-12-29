import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import type { ExplanationContext } from "../../api/timekeeping-types";
import { ExplanationForm } from "./explanation-form";

const h = vi.hoisted(() => ({
  api: { explanationContext: vi.fn(), day: vi.fn(), month: vi.fn(), createRequest: vi.fn(), submitRequest: vi.fn(), myRequests: vi.fn() },
  navigate: vi.fn(),
}));
vi.mock("../../api/timekeeping-api", () => ({ timekeepingApi: h.api }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => h.navigate }));

const CTX: ExplanationContext = { remaining: 5, suggestedOut: "11:30:00", evidence: [{ kind: "SCHEDULE", label: "Lịch dạy ca sáng · 2 tiết", ref: "s1" }] };
const DAY = { date: "2026-10-14", missing: "OUT", shift: { name: "Ca sáng", start: "07:30:00", end: "11:30:00" } };

function renderForm(ctx: ExplanationContext = CTX, day: object = DAY) {
  h.api.explanationContext.mockResolvedValue(ctx);
  h.api.day.mockResolvedValue(day);
  h.api.myRequests.mockResolvedValue({ items: [] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><ExplanationForm date="2026-10-14" /></QueryClientProvider>);
}

afterEach(() => vi.clearAllMocks());

describe("ExplanationForm (G09)", () => {
  it("fills the suggested OUT time, shows the day's context and one contained button", async () => {
    const { container } = renderForm();
    expect(await screen.findByText("Còn 5 lượt")).toBeInTheDocument();
    expect(await screen.findByText("Thiếu giờ ra")).toBeInTheDocument();
    expect(screen.getByText("Ca sáng 07:30 – 11:30")).toBeInTheDocument();
    expect(screen.getAllByText("Không có")).toHaveLength(2);
    await waitFor(() => expect(screen.getByLabelText("Giờ ra đề nghị")).toHaveValue("11:30"));
    expect(screen.getByText("Gợi ý")).toBeInTheDocument();
    expect(screen.getByText("Lịch dạy ca sáng · 2 tiết")).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.queryByRole("button", { name: "Lưu nháp" })).not.toBeInTheDocument();
    expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(1);
  });

  it("sends the explanation and opens its detail", async () => {
    renderForm();
    h.api.createRequest.mockResolvedValue({ id: "r9", status: "DRAFT" });
    h.api.submitRequest.mockResolvedValue({ id: "r9", status: "PENDING" });
    await waitFor(() => expect(screen.getByLabelText("Giờ ra đề nghị")).toHaveValue("11:30"));
    fireEvent.click(screen.getByRole("button", { name: "Gửi giải trình" }));
    await waitFor(() => expect(h.navigate).toHaveBeenCalledWith(expect.objectContaining({ href: expect.stringContaining("?id=r9") })));
    expect(h.api.createRequest).toHaveBeenCalledWith({ type: "EXPLANATION", workDate: "2026-10-14", explanationReason: "FORGOT", proposedOut: "11:30" });
  });

  it("asks only for a reason in words on a late day, and uses none of the month's explanations (#583)", async () => {
    renderForm(CTX, { ...DAY, earlyMinutes: 0, lateMinutes: 129, missing: undefined, status: "LATE_EARLY" });
    h.api.createRequest.mockResolvedValue({ id: "r9", status: "DRAFT" });
    h.api.submitRequest.mockResolvedValue({ id: "r9", status: "PENDING" });
    expect(await screen.findByText("Đi muộn 129 phút")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByText("Còn 5 lượt")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gửi giải trình" }));
    expect(await screen.findByText("Nhập lý do đi muộn, về sớm")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Lý do"), { target: { value: "Kẹt xe" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi giải trình" }));
    await waitFor(() => expect(h.api.createRequest).toHaveBeenCalledWith({ type: "EXPLANATION", workDate: "2026-10-14", note: "Kẹt xe" }));
  });

  it("sends the explanation to the suggested person, or to the one the teacher picks", async () => {
    const approvers = [
      { userId: "m1", displayName: "Quản lý A", title: "Quản lý trực tiếp", resolver: "MANAGER", stepNo: 1 },
      { userId: "p1", displayName: "Trưởng phòng B", title: "Trưởng phòng đào tạo", resolver: "PDT", stepNo: 1 },
    ];
    renderForm({ ...CTX, approvers });
    h.api.createRequest.mockResolvedValue({ id: "r9", status: "DRAFT" });
    h.api.submitRequest.mockResolvedValue({ id: "r9", status: "PENDING" });
    expect(await screen.findByRole("radio", { name: /Quản lý A/ })).toBeChecked();
    await waitFor(() => expect(screen.getByLabelText("Giờ ra đề nghị")).toHaveValue("11:30"));
    fireEvent.click(screen.getByRole("radio", { name: /Trưởng phòng B/ }));
    fireEvent.click(screen.getByRole("button", { name: "Gửi giải trình" }));
    await waitFor(() => expect(h.api.submitRequest).toHaveBeenCalledWith("r9", undefined, "p1"));
  });

  it("asks for the IN time of a missing IN, and does not fill in the shift start", async () => {
    renderForm(CTX, { ...DAY, missing: "IN" });
    expect(await screen.findByLabelText("Giờ vào đề nghị")).toHaveValue("");
    expect(screen.queryByLabelText("Giờ ra đề nghị")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gửi giải trình" }));
    expect(await screen.findByText("Chọn giờ vào đề nghị")).toBeInTheDocument();
    expect(h.api.createRequest).not.toHaveBeenCalled();
  });

  it("fills in the tap the phone recorded and sends it as the proposed IN", async () => {
    renderForm({ ...CTX, attemptedIn: "07:24:00" }, { ...DAY, missing: "IN" });
    h.api.createRequest.mockResolvedValue({ id: "r9", status: "DRAFT" });
    h.api.submitRequest.mockResolvedValue({ id: "r9", status: "PENDING" });
    await waitFor(() => expect(screen.getByLabelText("Giờ vào đề nghị")).toHaveValue("07:24"));
    fireEvent.click(screen.getByRole("button", { name: "Gửi giải trình" }));
    await waitFor(() => expect(h.api.createRequest).toHaveBeenCalledWith({ type: "EXPLANATION", workDate: "2026-10-14", explanationReason: "FORGOT", proposedIn: "07:24" }));
  });

  it("leaves the refusal to the server when no explanation is left", async () => {
    renderForm({ ...CTX, remaining: 0 });
    h.api.createRequest.mockRejectedValue(new ApiClientError("Bạn đã dùng hết 5 lượt giải trình tháng này", "EXPLANATION_LIMIT", 422));
    await waitFor(() => expect(screen.getByLabelText("Giờ ra đề nghị")).toHaveValue("11:30"));
    expect(screen.queryByText(/3 lượt/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gửi giải trình" }));
    expect(await screen.findByText("Bạn đã dùng hết 5 lượt giải trình tháng này")).toBeInTheDocument();
  });
});
