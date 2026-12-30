import { describe, expect, it } from "vitest";

import { bucketOf, denseBuckets, histogramSummary } from "./punch-in-histogram";

describe("denseBuckets", () => {
  it("fills 15-minute steps with zeros, half an hour past either end", () => {
    const out = denseBuckets([{ time: "07:30", in: 4 }, { time: "08:15", in: 1 }]);
    expect(out[0]).toEqual({ time: "07:00", in: 0 });
    expect(out[out.length - 1]).toEqual({ time: "08:45", in: 0 });
    expect(out).toHaveLength(8);
    expect(out.find((b) => b.time === "07:30")?.in).toBe(4);
    expect(out.find((b) => b.time === "07:15")?.in).toBe(0);
  });

  it("stays inside the day and works with no data", () => {
    const out = denseBuckets([{ time: "00:15", in: 1 }, { time: "23:45", in: 2 }]);
    expect(out[0].time).toBe("00:00");
    expect(out[out.length - 1]).toEqual({ time: "23:45", in: 2 });
    expect(denseBuckets([])).toEqual([]);
  });
});

describe("shift start", () => {
  const buckets = [{ time: "07:45", in: 3 }, { time: "08:15", in: 1 }];

  it("counts from the shift of that day, and says nothing about lateness without one", () => {
    expect(histogramSummary(buckets, "08:00")).toContain("1 lượt từ 08:00 trở đi");
    expect(histogramSummary(buckets)).not.toContain("trở đi");
  });

  it("keeps the reference line on the axis", () => {
    expect(bucketOf("08:10")).toBe("08:00");
    expect(denseBuckets([], "13:05").map((bucket) => bucket.time)).toContain("13:00");
  });
});
