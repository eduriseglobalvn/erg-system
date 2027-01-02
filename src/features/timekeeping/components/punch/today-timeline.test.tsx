import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TodayTimeline } from "./today-timeline";

const at = (time: string) => `2026-11-06T${time}:00+07:00`;

describe("TodayTimeline", () => {
  it("gives each lesson its class, subject, full hours, room and school", () => {
    render(
      <TodayTimeline
        now="09:00"
        today={{
          periods: [
            { className: "6/10", subject: "IC3 GS6", levelName: "Level 1", start: at("09:15"), end: at("10:00"), room: "Phòng máy 1", schoolName: "THCS Cầu Giấy" },
            { className: "7/3", subject: "MOS Word", start: at("13:30"), end: at("14:15") },
          ],
        }}
      />,
    );
    expect(screen.getByText("Lớp 6/10 · IC3 GS6 · Level 1")).toBeInTheDocument();
    expect(screen.getByText("09:15 – 10:00")).toBeInTheDocument();
    expect(screen.getByText("Phòng máy 1 · THCS Cầu Giấy")).toBeInTheDocument();
    expect(screen.getByText("Lớp 7/3 · MOS Word")).toBeInTheDocument();
    expect(screen.getByText("Chưa xếp phòng")).toBeInTheDocument();
  });
});
