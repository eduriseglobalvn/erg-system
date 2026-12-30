import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";

import { firstWithData } from "./monitor-charts";
import { ALL, MonitorTopicPanel, type TopicFocus } from "./monitor-topic-panel";
import type { MonitorView } from "./monitor-view";

const count = (assigned: number, good: number) => ({ assigned, done: good, good, weak: 0 });
const row = (id: string, name: string, topics: unknown[]) => ({ fullName: name, id, name, unit: { topics } });
const view = {
  monitor: { topics: ["Mạng", "Bảng tính", "Chưa giao"] },
  rows: [row("a", "THCS A", [count(10, 5), count(10, 1), count(0, 0)]), row("b", "THCS B", [count(30, 30), count(0, 0), count(0, 0)])],
  school: null,
  since: "05/10",
  unitWord: "trường",
} as unknown as MonitorView;

function Panel() {
  const [focus, setFocus] = useState<TopicFocus>({ by: "topic", topic: ALL, unitId: ALL });
  return <MonitorTopicPanel focus={focus} onFocus={setFocus} view={view} />;
}
const bars = () => screen.getAllByRole("button", { name: /: tốt/ }).map((bar) => bar.textContent);

it("shows one chart: topics over all schools, then the schools of a topic, then the topics of a school", () => {
  render(<Panel />);
  // Topics nobody was given work in stay out.
  expect(bars()).toEqual(["Mạng88% tốt", "Bảng tính10% tốt"]);

  fireEvent.click(screen.getByRole("button", { name: /^Mạng/ }));
  expect(screen.getByRole("combobox", { name: "Chủ đề" })).toHaveTextContent("Mạng");
  expect(bars()).toEqual(["THCS A50% tốt", "THCS B100% tốt"]);

  fireEvent.click(screen.getByRole("button", { name: /^THCS A/ }));
  expect(screen.getByRole("combobox", { name: "Trường" })).toHaveTextContent("THCS A");
  expect(bars()).toEqual(["Mạng50% tốt", "Bảng tính10% tốt"]);

  fireEvent.click(screen.getByRole("button", { name: "Theo trường" }));
  expect(bars()).toEqual(["THCS A30% tốt", "THCS B100% tốt"]);
});

it("starts a weekly chart at the first week with a figure and keeps a gap after it", () => {
  const week = (value: number | null) => ({ values: { did: value, none: value } });
  expect(firstWithData([week(null), week(null), week(0), week(null), week(50)])).toBe(2);
  expect(firstWithData([week(null), week(null)])).toBe(0);
});
