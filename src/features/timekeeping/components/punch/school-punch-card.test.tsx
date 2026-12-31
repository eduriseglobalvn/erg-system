import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import { COMPANY_TODAY } from "@/test/fixtures/timekeeping-punch-fixtures";
import type { SchoolPunchToday } from "../../api/timekeeping-types";
import { PunchTodayPage } from "./punch-today-page";

const h = vi.hoisted(() => ({
  api: { today: vi.fn(), month: vi.fn(), schoolPunch: vi.fn() },
  navigate: vi.fn(),
  request: vi.fn(),
  stop: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
  geo: { reading: { lat: 21, lng: 105.8, accuracyM: 20, at: 0 } as object | null, error: null as string | null },
}));
vi.mock("../../api/timekeeping-api", async (importOriginal) => ({ ...(await importOriginal<object>()), timekeepingApi: h.api }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => h.navigate }));
vi.mock("sonner", () => ({ toast: h.toast }));
vi.mock("../../hooks/use-server-clock", () => ({ useServerClock: () => ({ now: () => new Date("2027-01-06T13:45:00+07:00"), offsetMs: 0, ready: true }) }));
vi.mock("../../hooks/use-geolocation", () => ({ useGeolocation: () => ({ ...h.geo, request: h.request, stop: h.stop }) }));

const at = (time: string) => `2027-01-06T${time}:00+07:00`;
const SCHOOL: SchoolPunchToday = {
  schoolId: "s1", schoolName: "Cơ sở A", sites: [{ id: "st1", name: "Cổng chính", lat: 21, lng: 105.8, radiusM: 150 }],
  periodStart: at("14:00"), periodEnd: at("15:30"), inOpensAt: at("13:00"), inClosesAt: at("15:30"), outOpensAt: at("15:30"), outClosesAt: at("16:30"),
  nextDirection: "IN", lateMinutesIfNow: 0,
};

const open = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PunchTodayPage /></QueryClientProvider>,
);
const block = async (name = "Tại trường Cơ sở A") => within(await screen.findByRole("region", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  h.geo.reading = { lat: 21, lng: 105.8, accuracyM: 20, at: 0 };
  h.geo.error = null;
  h.api.month.mockResolvedValue({});
  h.api.today.mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: [SCHOOL] });
  h.api.schoolPunch.mockResolvedValue({ direction: "IN", serverTime: at("13:45"), lateMinutes: 0, messageVi: "Đã chấm vào" });
});
afterEach(() => vi.restoreAllMocks());

describe("the «Tại trường» block", () => {
  it.each([undefined, []])("leaves the screen as it was without an assignment (%s)", async (schoolPunches) => {
    h.api.today.mockResolvedValue({ ...COMPANY_TODAY, schoolPunches });
    open();
    await waitFor(() => expect(screen.getByRole("button", { name: "Chấm vào" })).toBeEnabled());
    expect(screen.queryByText(/Tại trường|tại trường|Công ngày/)).not.toBeInTheDocument();
    expect(h.request).not.toHaveBeenCalled();
  });

  it("shows the window times the server sends", async () => {
    h.api.today.mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: [{ ...SCHOOL, inOpensAt: at("10:15"), outClosesAt: at("18:45") }] });
    open();
    const school = await block();
    expect(school.getByText("Chấm vào từ 10:15")).toBeInTheDocument();
    expect(school.getByText("Chấm ra 15:30–18:45")).toBeInTheDocument();
  });

  it("sits beside the daily punch, each with its own button and only one contained", async () => {
    const { container } = open();
    const school = await block();
    expect(screen.getByRole("heading", { name: "Công ngày" })).toBeInTheDocument();
    expect(school.getByText("Tiết 14:00–15:30")).toBeInTheDocument();
    expect(school.getByRole("button", { name: "Chấm vào tại trường" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Chấm vào" })).toBeEnabled();
    expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(1);
    expect(h.request).toHaveBeenCalled();
  });

  it("becomes the page's main action once the daily punch has nothing to press", async () => {
    h.api.today.mockResolvedValue({ ...COMPANY_TODAY, blockCode: "ALREADY_OUT", schoolPunches: [SCHOOL] });
    open();
    expect((await block()).getByRole("button", { name: "Chấm vào tại trường" })).toHaveClass("MuiButton-contained");
  });

  it("sends only the school punch, with the fix, and reads today again", async () => {
    open();
    fireEvent.click((await block()).getByRole("button", { name: "Chấm vào tại trường" }));
    await waitFor(() => expect(h.toast.success).toHaveBeenCalledWith("Đã chấm vào tại trường lúc 13:45"));
    expect(h.api.schoolPunch).toHaveBeenCalledWith({ schoolId: "s1", direction: "IN", lat: 21, lng: 105.8, accuracyM: 20, mockReported: false }, expect.any(String));
    expect(h.api.today.mock.calls.length).toBeGreaterThan(1);
    expect(h.navigate).not.toHaveBeenCalled();
  });

  it("sends one request for two presses before the screen redraws", async () => {
    open();
    const button = (await block()).getByRole("button", { name: "Chấm vào tại trường" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(h.toast.success).toHaveBeenCalled());
    expect(h.api.schoolPunch).toHaveBeenCalledTimes(1);
  });

  it("drops the retry advice once today shows the punch arrived after all", async () => {
    const after = { ...SCHOOL, in: { serverTime: at("13:45"), lateMinutes: 0 }, nextDirection: "OUT" as const, blockCode: "NOT_OPEN_YET" };
    h.api.today.mockResolvedValueOnce({ ...COMPANY_TODAY, schoolPunches: [SCHOOL] }).mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: [after] });
    h.api.schoolPunch.mockRejectedValue(new ApiClientError("down", "X", 0));
    open();
    const school = await block();
    fireEvent.click(school.getByRole("button", { name: "Chấm vào tại trường" }));
    expect(await school.findByText("Đã vào lúc 13:45")).toBeInTheDocument();
    await waitFor(() => expect(h.api.schoolPunch).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(school.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    [{ direction: "IN" as const, serverTime: at("14:05"), lateMinutes: 5 }, "Đã chấm vào tại trường lúc 14:05 · trễ 5 phút"],
    [{ direction: "OUT" as const, serverTime: at("15:41") }, "Đã chấm ra tại trường lúc 15:41"],
  ])("says in the toast that it was the school punch", async (result, text) => {
    h.api.schoolPunch.mockResolvedValue(result);
    open();
    fireEvent.click((await block()).getByRole("button", { name: "Chấm vào tại trường" }));
    await waitFor(() => expect(h.toast.success).toHaveBeenCalledWith(text));
  });

  it("keeps the key when the answer never came, and takes a new one after a refusal", async () => {
    h.api.schoolPunch
      .mockRejectedValueOnce(new ApiClientError("down", "X", 0))
      .mockRejectedValueOnce(new ApiClientError("Ngoài vùng, cách 200 m", "OUTSIDE_PUNCH_ZONE", 422))
      .mockResolvedValue({ direction: "IN" });
    open();
    const school = await block();
    const press = () => fireEvent.click(school.getByRole("button", { name: "Chấm vào tại trường" }));
    press();
    expect(await school.findByText("Không kết nối được máy chủ. Bấm lại để thử lại, lượt chấm sẽ không bị trùng.")).toBeInTheDocument();
    await waitFor(() => expect(school.getByRole("button", { name: "Chấm vào tại trường" })).toBeEnabled());
    press();
    await waitFor(() => expect(h.toast.error).toHaveBeenCalledWith("Ngoài vùng, cách 200 m"));
    expect(school.queryByText("Ngoài vùng, cách 200 m")).not.toBeInTheDocument();
    await waitFor(() => expect(school.getByRole("button", { name: "Chấm vào tại trường" })).toBeEnabled());
    press();
    await waitFor(() => expect(h.api.schoolPunch).toHaveBeenCalledTimes(3));
    const keys = h.api.schoolPunch.mock.calls.map((call) => call[1]);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[1]);
  });

  it("offers to ask for the location again after a denial, without touching the daily punch", async () => {
    h.geo.reading = null;
    h.geo.error = "denied";
    open();
    const school = await block();
    expect(school.getByText("Bật quyền vị trí cho trình duyệt để chấm công")).toBeInTheDocument();
    h.request.mockClear();
    fireEvent.click(school.getByRole("button", { name: "Thử lại vị trí" }));
    expect(h.request).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Chấm vào" })).toBeEnabled();
  });

  it("is locked offline and keeps no tap for later", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    open();
    const school = await block();
    expect(school.getByText("Cần có mạng để chấm tại trường")).toBeInTheDocument();
    expect(school.getByRole("button", { name: "Chấm vào tại trường" })).toBeDisabled();
    expect(school.queryByRole("button", { name: /Ghi lại/ })).not.toBeInTheDocument();
  });

  const seen = () => document.dispatchEvent(new Event("visibilitychange"));

  it("asks for the location again when the phone comes back to the page", async () => {
    open();
    await block();
    h.request.mockClear();
    seen();
    expect(h.request).toHaveBeenCalledTimes(1);
  });

  it("watches the location only while a punch is open", async () => {
    h.api.today.mockResolvedValueOnce({ ...COMPANY_TODAY, schoolPunches: [SCHOOL] })
      .mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: [{ ...SCHOOL, nextDirection: "OUT", blockCode: "NOT_OPEN_YET" }] });
    open();
    const school = await block();
    expect(h.stop).not.toHaveBeenCalled();
    fireEvent.click(school.getByRole("button", { name: "Chấm vào tại trường" }));
    await waitFor(() => expect(h.stop).toHaveBeenCalled());
    h.request.mockClear();
    seen();
    expect(h.request).not.toHaveBeenCalled();
  });

  it.each([
    ["the server has moved on to the check-out", { ...COMPANY_TODAY, schoolPunches: [{ ...SCHOOL, nextDirection: "OUT" as const }] }],
    ["the day has changed", { ...COMPANY_TODAY, date: "2027-01-07", schoolPunches: [SCHOOL] }],
  ])("drops the retry advice of a lost check-in once %s", async (_, later) => {
    h.api.today.mockResolvedValueOnce({ ...COMPANY_TODAY, schoolPunches: [SCHOOL] }).mockResolvedValue(later);
    h.api.schoolPunch.mockRejectedValue(new ApiClientError("down", "X", 0));
    open();
    const school = await block();
    fireEvent.click(school.getByRole("button", { name: "Chấm vào tại trường" }));
    await waitFor(() => expect(h.api.today.mock.calls.length).toBeGreaterThan(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(school.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("still says why when the refusal takes the block away", async () => {
    h.api.today.mockResolvedValueOnce({ ...COMPANY_TODAY, schoolPunches: [SCHOOL] }).mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: [] });
    h.api.schoolPunch.mockRejectedValue(new ApiClientError("Bạn không còn được gán chấm tại trường này", "ASSIGNMENT_NOT_FOUND", 404));
    open();
    fireEvent.click((await block()).getByRole("button", { name: "Chấm vào tại trường" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Tại trường Cơ sở A" })).not.toBeInTheDocument());
    expect(h.toast.error).toHaveBeenCalledWith("Bạn không còn được gán chấm tại trường này");
  });

  it("shows the server's sentence when the timetable cannot be read, and keeps the key", async () => {
    h.api.schoolPunch.mockRejectedValue(new ApiClientError("Chưa đọc được lịch dạy, thử lại sau ít phút", "SCHEDULE_UNAVAILABLE", 503));
    open();
    const school = await block();
    const press = () => fireEvent.click(school.getByRole("button", { name: "Chấm vào tại trường" }));
    press();
    expect(await school.findByRole("alert")).toHaveTextContent("Chưa đọc được lịch dạy, thử lại sau ít phút");
    expect(h.toast.error).not.toHaveBeenCalled();
    await waitFor(() => expect(school.getByRole("button", { name: "Chấm vào tại trường" })).toBeEnabled());
    press();
    await waitFor(() => expect(h.api.schoolPunch).toHaveBeenCalledTimes(2));
    expect(h.api.schoolPunch.mock.calls[1][1]).toBe(h.api.schoolPunch.mock.calls[0][1]);
  });

  it("never holds a punch back to send it later", async () => {
    h.api.schoolPunch.mockRejectedValue(new ApiClientError("down", "X", 0));
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: 3 }, queries: { retry: false } } })}><PunchTodayPage /></QueryClientProvider>);
    const school = await block();
    onlineManager.setOnline(false);
    fireEvent.click(school.getByRole("button", { name: "Chấm vào tại trường" }));
    await waitFor(() => expect(h.api.schoolPunch).toHaveBeenCalledTimes(1));
    expect(await school.findByRole("alert")).toBeInTheDocument();
    onlineManager.setOnline(true);
    expect(h.api.schoolPunch).toHaveBeenCalledTimes(1);
  });

  it("gives two schools two blocks", async () => {
    h.api.today.mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: [SCHOOL, { ...SCHOOL, schoolId: "s2", schoolName: "Cơ sở B" }] });
    open();
    await block();
    await block("Tại trường Cơ sở B");
  });
});

describe("opened from a reminder", () => {
  const two = [SCHOOL, { ...SCHOOL, schoolId: "s2", schoolName: "Cơ sở B" }];
  afterEach(() => {
    window.location.hash = "";
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it.each([
    ["#tai-truong-s2", "tai-truong-s2"],
    ["#tai-truong", "tai-truong"],
    ["#tai-truong-gone", "tai-truong"],
  ])("scrolls %s to #%s", async (hash, id) => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) { scrolled.push(this.id); };
    window.location.hash = hash;
    h.api.today.mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: two });
    open();
    await block("Tại trường Cơ sở B");
    await waitFor(() => expect(scrolled).toEqual([id]));
  });
});
