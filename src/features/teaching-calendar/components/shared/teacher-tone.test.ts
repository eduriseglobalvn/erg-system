import { expect, it } from "vitest";

import { overlapClusters, overlapLanes, teacherTone } from "./teacher-tone";

it("gives the same tone to the same teacher", () => {
  expect(teacherTone("abc-123")).toBe(teacherTone("abc-123"));
});

it("puts overlapping events in one cluster and consecutive ones in separate clusters", () => {
  const e = (startTime: string, endTime: string) => ({ endTime, startTime });
  const clusters = overlapClusters([e("13:00", "13:45"), e("07:00", "07:45"), e("13:30", "14:15"), e("07:45", "08:30")]);
  expect(clusters.map((cluster) => cluster.length)).toEqual([1, 1, 2]);
  expect(clusters[2].map((item) => item.startTime)).toEqual(["13:00", "13:30"]);
});

it("packs a chained cluster into the fewest lanes instead of one slice per event", () => {
  const e = (startTime: string, endTime: string) => ({ endTime, startTime });
  // 4 tiet noi chuoi nhung toi da chi 2 tiet cung luc -> 2 lan, moi tiet rong 50%.
  const laid = overlapLanes([e("13:00", "13:45"), e("13:30", "14:15"), e("13:50", "14:35"), e("14:20", "15:05")]);
  expect(laid.map((item) => item.lanes)).toEqual([2, 2, 2, 2]);
  expect(laid.map((item) => item.lane)).toEqual([0, 1, 0, 1]);
});
