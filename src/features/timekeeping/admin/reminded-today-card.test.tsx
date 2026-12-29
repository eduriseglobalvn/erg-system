import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PunchReminder } from "../api/timekeeping-types";
import { RemindedTodayCard } from "./reminded-today-card";

vi.mock("./use-punch-remind", () => ({ useReminderNow: () => new Date("2026-12-29T08:42:00+07:00") }));

const at = (time: string) => `2026-12-29T${time}:00+07:00`;
const sent = (userId: string, name: string, time: string, by: string, punchedInAt: string | null = null): PunchReminder => ({ userId, name, at: at(time), remindedBy: by, punchedInAt });

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.clearAllMocks());

describe("RemindedTodayCard", () => {
  it("groups by person, latest reminder first, and says who has punched in since", () => {
    const { container } = render(<RemindedTodayCard reminders={[
      sent("c", "Trần C", "08:05", "Admin A", at("08:12")),
      sent("v", "K' Vảng", "08:30", "Admin B"),
      sent("v", "K' Vảng", "08:10", "Admin A"),
    ]} />);
    expect(screen.getByRole("heading", { name: "Đã nhắc hôm nay (2 người)" })).toBeInTheDocument();
    const text = container.textContent ?? "";
    const order = ["K' Vảng", "Lần 2 08:30 · 12 phút trước · Admin B", "Lần 1 08:10 · 32 phút trước · Admin A", "Trần C", "Lần 1 08:05 · 37 phút trước · Admin A · đã chấm vào 08:12"].map((part) => text.indexOf(part));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("says nobody was reminded", () => {
    render(<RemindedTodayCard reminders={[]} />);
    expect(screen.getByText("Hôm nay chưa nhắc ai.")).toBeInTheDocument();
  });

  it("stays away when the backend sends no history", () => {
    const { container } = render(<RemindedTodayCard reminders={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows ten people and the rest on demand", () => {
    render(<RemindedTodayCard reminders={Array.from({ length: 12 }, (_, i) => sent(`u${i}`, `Người ${i}`, `08:${10 + i}`, "Admin A"))} />);
    expect(screen.queryByText("Người 0")).not.toBeInTheDocument(); // the oldest
    fireEvent.click(screen.getByRole("button", { name: "Xem thêm 2 người" }));
    expect(screen.getByText("Người 0")).toBeInTheDocument();
  });
});
