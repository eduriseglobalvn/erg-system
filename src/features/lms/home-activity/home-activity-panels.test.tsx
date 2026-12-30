import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { activityKpis, type HomeActivity, type HomeActivityDay } from "./home-activity-model";
import { ActivityHoursPanel, ActivityKpiStrip, ActivityTrendPanel, activityStripItems } from "./home-activity-panels";

const days: HomeActivityDay[] = Array.from({ length: 14 }, (_, index) => ({
  date: `2026-12-${String(11 + index).padStart(2, "0")}`,
  practice: index,
  test: 1,
  scoreSum: 80 * (index + 1),
  scoredCount: index + 1,
  activeStudents: index,
}));
const data: HomeActivity = {
  today: "2026-12-24",
  days,
  hours: Array.from({ length: 24 }, (_, hour) => ({ hour, today: hour === 9 ? 4 : 0, average: 1 })),
  schools: [],
  lastWeekSoFar: { submissions: 7, activeStudents: 13 },
};

describe("home activity panels", () => {
  it("shows the four numbers with their change against last week", () => {
    const items = activityStripItems(activityKpis(data), { label: "Đã xếp môn", value: "90%", hint: "9 / 10 người học" });
    render(<ActivityKpiStrip items={items} loading={false} />);

    expect(screen.getByRole("region", { name: "Số liệu chính" })).toBeInTheDocument();
    expect(screen.getByText("Đã xếp môn")).toBeInTheDocument();
    expect(screen.getByText("90%")).toBeInTheDocument();
    expect(screen.getAllByText("so với cùng giờ tuần trước")).toHaveLength(2);
    expect(screen.getByText("+100%")).toBeInTheDocument();
  });

  it("draws the charts once they load, and says so when there is nothing to draw", async () => {
    const { rerender } = render(<ActivityTrendPanel days={days} loading={false} range={7} title="Bài nộp theo ngày" />);
    expect(await screen.findByRole("img", { name: /Bài nộp theo ngày\. 77 bài nộp trong 7 ngày/ }, { timeout: 20_000 })).toBeInTheDocument();

    rerender(<ActivityHoursPanel hours={data.hours} live loading={false} />);
    expect(await screen.findByRole("img", { name: /4 bài nộp hôm nay/ })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Trực tiếp");

    rerender(<ActivityTrendPanel days={days.map((day) => ({ ...day, practice: 0, test: 0 }))} loading={false} range={30} title="Bài nộp theo ngày" />);
    expect(screen.getByText("Chưa có bài nộp trong 30 ngày qua.")).toBeInTheDocument();
  }, 30_000);
});
