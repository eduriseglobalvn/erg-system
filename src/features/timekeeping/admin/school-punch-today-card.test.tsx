import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import type { SchoolPunchRow } from "../api/timekeeping-types";
import { resultChips } from "./school-punch-rows";
import { SchoolPunchTodayCard } from "./school-punch-today-card";

const api = vi.hoisted(() => ({ rows: vi.fn() }));
vi.mock("../api/school-punch-api", () => ({ schoolPunchApi: api }));

const at = (time: string) => `2027-01-06T${time}:00+07:00`;
const row = (name: string, over: Partial<SchoolPunchRow>): SchoolPunchRow => ({
  userId: name, name, schoolId: "s1", schoolName: "Cơ sở A", periodStart: at("14:00"), periodEnd: at("15:30"), onLeave: false, ...over,
});
const ROWS = [
  row("Đủ Đúng", { inAt: at("13:50"), outAt: at("15:31"), inState: "ON_TIME", outState: "DONE" }),
  row("Đi Trễ", { inAt: at("14:05"), outAt: at("15:41"), lateMinutes: 5, inState: "LATE", outState: "DONE" }),
  row("Quên Vào", { outAt: at("15:35"), inState: "MISSING", outState: "DONE" }),
  row("Quên Ra", { inAt: at("14:10"), lateMinutes: 10, inState: "LATE", outState: "MISSING" }),
  row("Vắng Cả", { inState: "MISSING", outState: "MISSING" }),
  row("Đang Dạy", { inAt: at("13:55"), inState: "ON_TIME", outState: "PENDING" }),
  row("Chờ Ra", { inAt: at("13:55"), inState: "ON_TIME", outState: "NOT_OPEN" }),
  row("Chưa Vào", { inState: "PENDING", outState: "NOT_OPEN" }),
  row("Chiều Nay", { inState: "NOT_OPEN", outState: "NOT_OPEN" }),
  row("Nghỉ Phép", { onLeave: true, inState: undefined, outState: undefined }),
];

const open = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><SchoolPunchTodayCard date="2027-01-06" isToday schoolId="" /></QueryClientProvider>,
);
const line = (name: string) => screen.getByText(name).closest("tr") as HTMLElement;
const tab = (name: string) => screen.getByRole("tab", { name });

beforeEach(() => {
  vi.clearAllMocks();
  api.rows.mockResolvedValue({ rows: ROWS });
});

describe("the tracking of the extra punch at school", () => {
  it("says who is complete, late or missing; a missing check-in is never «Đủ»", async () => {
    open();
    await screen.findByText("Đủ Đúng");
    expect(line("Đủ Đúng")).toHaveTextContent("13:5015:31Đủ");
    expect(line("Đi Trễ")).toHaveTextContent("Trễ 5 phút");
    expect(line("Quên Vào")).toHaveTextContent("—15:35Thiếu vào");
    expect(line("Quên Ra")).toHaveTextContent("Trễ 10 phútThiếu ra");
    expect(line("Vắng Cả")).toHaveTextContent("Thiếu vào và ra");
    expect(line("Đang Dạy")).toHaveTextContent("Đã vào, chưa ra");
    expect(line("Chờ Ra")).toHaveTextContent("Đã vào, chờ giờ ra");
    expect(line("Chưa Vào")).toHaveTextContent("Đang chờ");
    expect(line("Chiều Nay")).toHaveTextContent("Chưa tới giờ");
    expect(line("Nghỉ Phép")).toHaveTextContent("Nghỉ có phép");
    expect(api.rows).toHaveBeenCalledWith({ date: "2027-01-06", schoolId: undefined }, expect.anything());
  });

  it("filters complete, missing and late", async () => {
    open();
    await screen.findByText("Đủ Đúng");
    expect(tab("Tất cả 10")).toBeInTheDocument();
    fireEvent.click(tab("Đủ 2"));
    expect(screen.queryByText("Quên Vào")).not.toBeInTheDocument();
    fireEvent.click(tab("Thiếu 3"));
    expect(screen.getByText("Quên Vào")).toBeInTheDocument();
    expect(screen.queryByText("Đi Trễ")).not.toBeInTheDocument();
    fireEvent.click(tab("Trễ 2"));
    expect(screen.getByText("Quên Ra")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Tìm nhân sự" }), { target: { value: "di tre" } });
    expect(screen.queryByText("Quên Ra")).not.toBeInTheDocument();
    expect(screen.getByText("Đi Trễ")).toBeInTheDocument();
  });

  it("shows nothing while the first load runs", () => {
    api.rows.mockReturnValue(new Promise(() => {}));
    expect(open().container).toBeEmptyDOMElement();
  });

  it.each([["no rows", () => api.rows.mockResolvedValue({ rows: [] })], ["no such API", () => api.rows.mockRejectedValue(new ApiClientError("x", "NOT_FOUND", 404))]])(
    "is not there with %s", async (_, arrange) => {
      arrange();
      const { container } = open();
      await waitFor(() => expect(api.rows).toHaveBeenCalled());
      await waitFor(() => expect(container).toBeEmptyDOMElement());
    });

  it("offers a retry when it fails, without taking the page down", async () => {
    api.rows.mockRejectedValueOnce(new ApiClientError("x", "X", 500));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Tải lại" }));
    expect(await screen.findByText("Đủ Đúng")).toBeInTheDocument();
  });
});

describe("resultChips when a direction is not expected (the school has no active site)", () => {
  it.each([
    [{}, "Không phải chấm"],
    [{ inState: "ON_TIME" as const }, "Đã vào"],
    [{ outState: "DONE" as const }, "Đã ra"],
    [{ inState: "PENDING" as const }, "Đang chờ"],
    [{ inState: "LATE" as const, lateMinutes: 4 }, "Trễ 4 phút"],
    [{ inState: "MISSING" as const }, "Thiếu vào"],
  ])("%o reads %s", (states, label) => {
    expect(resultChips({ onLeave: false, ...states }).map((chip) => chip.label)).toEqual([label]);
  });
});

it("gives the filter chips and the search field a 44 px touch target", async () => {
  open();
  await screen.findByText("Đủ Đúng");
  expect(getComputedStyle(screen.getByRole("tab", { name: /^Tất cả/ })).height).toBe("44px");
  expect(getComputedStyle(screen.getByLabelText("Tìm nhân sự").parentElement as HTMLElement).minHeight).toBe("44px");
});
