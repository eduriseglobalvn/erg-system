import { expect, it } from "vitest";

import { foldedLanes, overlapClusters, overlapLanes, teacherTone, teacherTonesFor } from "./teacher-tone";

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

it("gives each teacher of a known list its own tone, whatever order the list comes in", () => {
  const ids = ["t5", "t1", "t4", "t2", "t3"];
  const toneOf = teacherTonesFor(ids);
  expect(new Set(ids.map((id) => toneOf(id))).size).toBe(ids.length);
  expect(teacherTonesFor([...ids].reverse())("t3")).toBe(toneOf("t3"));
  // Someone outside the list still gets the hashed tone.
  expect(toneOf("stranger")).toBe(teacherTone("stranger"));
});

it("folds lanes past the cap into +N groups and keeps a lone hidden event visible", () => {
  const e = (id: string, startTime = "07:00", endTime = "07:45") => ({ endTime, id, startTime });
  // 6 at once, cap 4: 3 shown, the other 3 behind one "+3".
  const six = foldedLanes(["a", "b", "c", "d", "e", "f"].map((id) => e(id)), 4);
  expect(six.shown.map((item) => [item.event.id, item.lane, item.lanes])).toEqual([["a", 0, 4], ["b", 1, 4], ["c", 2, 4]]);
  expect(six.more.map((group) => group.map((item) => item.id))).toEqual([["d", "e", "f"]]);
  // 4 at once fits: nothing folded.
  expect(foldedLanes(["a", "b", "c", "d"].map((id) => e(id)), 4).more).toEqual([]);
  // A chained cluster, 5 at once early on then 4 at once: the early pair folds into "+2"; the later lone one is simply shown in the last lane.
  const chained = foldedLanes([e("long", "06:45", "08:15"), e("a1"), e("a2"), e("a3"), e("a4"), e("b1", "08:00", "08:45"), e("b2", "08:00", "08:45"), e("b3", "08:00", "08:45")], 4);
  expect(chained.more.map((group) => group.map((item) => item.id))).toEqual([["a3", "a4"]]);
  expect(chained.shown.find((item) => item.event.id === "b3")).toMatchObject({ lane: 3, lanes: 4 });
  expect(chained.shown).toHaveLength(6);
});
