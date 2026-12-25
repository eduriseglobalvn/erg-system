import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import { COMPANY_TODAY, PUNCH_RESULT } from "@/test/fixtures/timekeeping-punch-fixtures";
import { PunchTodayPage } from "./punch-today-page";
import { PunchVerifyPage } from "./punch-verify-page";

const h = vi.hoisted(() => ({ api: { today: vi.fn(), month: vi.fn(), punch: vi.fn() } }));
vi.mock("../../api/timekeeping-api", async (original) => ({ ...(await original<object>()), timekeepingApi: h.api }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("../../hooks/use-server-clock", () => ({ useServerClock: () => ({ now: () => new Date(2026, 10, 7, 8, 0, 0), offsetMs: 0, ready: true }) }));

const YESTERDAY_IN = { ...COMPANY_TODAY, nextDirection: "OUT" as const, in: { code: "CC-0001", serverTime: "2026-11-06T07:58:00+07:00" } };
const NEW_DAY = { ...COMPANY_TODAY, date: "2026-11-07" };

const open = (ui: ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: false } } })}>{ui}</QueryClientProvider>);
const comeBack = () => act(() => { focusManager.setFocused(false); focusManager.setFocused(true); });
const tap = async (name: string) => {
  const button = await screen.findByRole("button", { name });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

beforeEach(() => {
  vi.clearAllMocks();
  h.api.month.mockResolvedValue({});
});
afterEach(() => {
  focusManager.setFocused(undefined);
  vi.useRealTimers();
});

describe("a punch screen left open", () => {
  it("never sends yesterday's OUT: it reloads and waits for another tap", async () => {
    h.api.today.mockResolvedValueOnce(YESTERDAY_IN).mockResolvedValue(NEW_DAY);
    open(<PunchVerifyPage />);
    await tap("Chấm ra");
    expect(await screen.findByText(/vừa thay đổi/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chấm vào" })).toBeInTheDocument();
    expect(h.api.punch).not.toHaveBeenCalled();
  });

  it("offers Chấm vào again when the teacher comes back the day after punching out", async () => {
    h.api.today.mockResolvedValueOnce({ ...YESTERDAY_IN, nextDirection: undefined, out: { code: "CC-0002" } }).mockResolvedValue(NEW_DAY);
    open(<PunchTodayPage />);
    await screen.findByRole("button", { name: "Đã chấm ra" });
    comeBack();
    await waitFor(() => expect(screen.getByRole("button", { name: "Chấm vào" })).toBeEnabled());
  });

  it("turns into Chấm ra once the shift is over, without a reload", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    h.api.today.mockResolvedValueOnce(COMPANY_TODAY).mockResolvedValue({ ...COMPANY_TODAY, nextDirection: "OUT" });
    open(<PunchTodayPage />);
    await screen.findByRole("button", { name: "Chấm vào" });
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(await screen.findByRole("button", { name: "Chấm ra" })).toBeInTheDocument();
  });

  it("asks for the state again after a rejected punch", async () => {
    h.api.today.mockResolvedValue(COMPANY_TODAY);
    h.api.punch.mockRejectedValue(new ApiClientError("Đã hết giờ chấm vào", "PUNCH_WINDOW", 409));
    open(<PunchVerifyPage />);
    await tap("Chấm vào");
    await screen.findByText("Đã hết giờ chấm vào");
    // Initial load, the check before sending, and the reload after the refusal.
    await waitFor(() => expect(h.api.today).toHaveBeenCalledTimes(3));
  });

  const lost = () => new ApiClientError("Cannot connect", "NETWORK_ERROR", 0);
  const STORED_IN = { ...COMPANY_TODAY, nextDirection: "OUT" as const, in: { code: "CC-0001", serverTime: "2026-11-06T07:58:00+07:00", status: "VALID" as const } };
  const STORED_OUT = { ...STORED_IN, nextDirection: undefined, out: { code: "CC-0002", serverTime: "2026-11-06T17:02:00+07:00", status: "VALID" as const } };

  it.each([
    ["Chấm vào", COMPANY_TODAY, STORED_IN, "Đã chấm vào lúc 07:58"],
    ["Chấm ra", STORED_IN, STORED_OUT, "Đã chấm ra lúc 17:02"],
  ])("shows a lost %s the server did store as done, with no punch button left", async (name, before, after, title) => {
    h.api.today.mockResolvedValue(before);
    h.api.punch.mockImplementationOnce(() => { h.api.today.mockResolvedValue(after); return Promise.reject(lost()); });
    open(<PunchVerifyPage />);
    await tap(name);
    expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.queryByText(/không bị trùng/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Chấm (vào|ra)/ })).not.toBeInTheDocument();
    expect(h.api.punch).toHaveBeenCalledTimes(1);
  });

  it("retries a lost check-in with the same key while the server still offers it", async () => {
    h.api.today.mockResolvedValue(COMPANY_TODAY);
    h.api.punch.mockRejectedValueOnce(lost()).mockResolvedValue(PUNCH_RESULT);
    open(<PunchVerifyPage />);
    await tap("Chấm vào");
    await screen.findByText(/không bị trùng/);
    await waitFor(() => expect(h.api.today).toHaveBeenCalledTimes(3));
    await tap("Chấm vào");
    await waitFor(() => expect(h.api.punch).toHaveBeenCalledTimes(2));
    expect(h.api.punch.mock.calls[1][0].direction).toBe("IN");
    expect(h.api.punch.mock.calls[1][1]).toBe(h.api.punch.mock.calls[0][1]);
  });

  it("follows the server once it only offers the check-out: the lost check-in can no longer be sent", async () => {
    h.api.today.mockResolvedValue(COMPANY_TODAY);
    // The IN window closed meanwhile: every IN would now be refused.
    h.api.punch.mockImplementationOnce(() => { h.api.today.mockResolvedValue({ ...COMPANY_TODAY, nextDirection: "OUT" }); return Promise.reject(lost()); }).mockResolvedValue(PUNCH_RESULT);
    open(<PunchVerifyPage />);
    await tap("Chấm vào");
    await tap("Chấm ra");
    await waitFor(() => expect(h.api.punch).toHaveBeenCalledTimes(2));
    expect(h.api.punch.mock.calls[1][0].direction).toBe("OUT");
    expect(h.api.punch.mock.calls[1][1]).not.toBe(h.api.punch.mock.calls[0][1]);
  });

  it("keeps the key of a punch still in flight when the screen is left and opened again", async () => {
    h.api.today.mockResolvedValue(STORED_IN);
    h.api.punch.mockReturnValueOnce(new Promise(() => {})).mockResolvedValue(PUNCH_RESULT);
    const client = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: false } } });
    const screenOf = () => render(<QueryClientProvider client={client}><PunchVerifyPage /></QueryClientProvider>);
    const first = screenOf();
    await tap("Chấm ra");
    await waitFor(() => expect(h.api.punch).toHaveBeenCalledTimes(1));
    first.unmount();
    screenOf();
    await tap("Chấm ra");
    await waitFor(() => expect(h.api.punch).toHaveBeenCalledTimes(2));
    expect(h.api.punch.mock.calls[1][1]).toBe(h.api.punch.mock.calls[0][1]);
  });

  /** A check before sending that never answers, and gives up when the query is cancelled. */
  const abortable = (signal?: AbortSignal) => new Promise((_, reject) => signal?.addEventListener("abort", () => reject(new DOMException("", "AbortError"))));

  it("sends nothing once the screen was left during the check before sending", async () => {
    h.api.today.mockResolvedValueOnce(YESTERDAY_IN).mockImplementation(abortable);
    const view = open(<PunchVerifyPage />);
    await tap("Chấm ra");
    await waitFor(() => expect(h.api.today).toHaveBeenCalledTimes(2));
    view.unmount();
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(h.api.punch).not.toHaveBeenCalled();
  });

  it("sends nothing when the check before sending was cancelled and brought no new state", async () => {
    h.api.today.mockResolvedValueOnce(YESTERDAY_IN).mockImplementation(abortable);
    const client = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: false } } });
    render(<QueryClientProvider client={client}><PunchVerifyPage /></QueryClientProvider>);
    await tap("Chấm ra");
    await waitFor(() => expect(h.api.today).toHaveBeenCalledTimes(2));
    await act(() => client.cancelQueries({ queryKey: ["timekeeping", "today"] }));
    expect(await screen.findByText(/chưa gửi lượt chấm/)).toBeInTheDocument();
    expect(h.api.punch).not.toHaveBeenCalled();
  });

  it("tells the home card too, and offers the check-out only after that is closed", async () => {
    h.api.today.mockResolvedValue(COMPANY_TODAY);
    h.api.punch.mockImplementationOnce(() => { h.api.today.mockResolvedValue(STORED_IN); return Promise.reject(lost()); });
    const client = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: false } } });
    const verify = render(<QueryClientProvider client={client}><PunchVerifyPage /></QueryClientProvider>);
    await tap("Chấm vào");
    await screen.findByRole("heading", { name: "Đã chấm vào lúc 07:58" });
    verify.unmount();
    render(<QueryClientProvider client={client}><PunchTodayPage /></QueryClientProvider>);
    expect(await screen.findByText("Đã chấm vào lúc 07:58")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chấm ra" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(await screen.findByRole("button", { name: "Chấm ra" })).toBeInTheDocument();
  });
});
