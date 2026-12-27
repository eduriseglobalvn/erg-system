import { expect, test } from "vitest";
import type { RankEventKind } from "@/lib/api/generated/graphql";

import { countdown, gameNotices } from "./student-game-banner";

const event = (id: string, startsAt: string, endsAt: string, multiplier = 2, more: { kind?: RankEventKind; species?: string } = {}) => ({ id, title: `Sự kiện ${id}`, note: "", startsAt, endsAt, multiplier, kind: "XP" as RankEventKind, species: null, ...more });
const now = Date.parse("2026-12-25T12:00:00+07:00");
const on = ["2026-12-24T00:00:00+07:00", "2026-12-26T00:00:00+07:00"] as const;

test("a running event, a coming one and the next reset each give a banner; an ended event gives none", () => {
  const notices = gameNotices({
    paused: false,
    nextReset: { startsOn: "2027-01-05", name: "Mùa xuân", announcement: "" },
    events: [event("a", ...on), event("b", "2026-12-27T00:00:00+07:00", "2026-12-28T00:00:00+07:00", 1), event("c", "2026-12-01T00:00:00+07:00", "2026-12-02T00:00:00+07:00")],
  }, now);
  expect(notices.map((n) => [n.id, n.tone, n.tag, n.cta])).toEqual([
    ["event:a:on", "running", "SỰ KIỆN · ĐANG DIỄN RA", "work"],
    ["event:b:soon", "soon", "SỰ KIỆN · SẮP DIỄN RA", "rank"],
    ["reset:2027-01-05", "reset", "RESET RANK", "rank"],
  ]);
  expect(notices[0]).toMatchObject({ badge: ["×2", "XP"], fact: "XP rank ×2 cho bài nộp trong sự kiện", until: on[1], untilLabel: "Còn" });
  expect(notices[1]).toMatchObject({ badge: ["TIN", "MỚI"], fact: undefined, untilLabel: "Bắt đầu sau" });
  expect(notices[2].title).toBe("Mùa xuân bắt đầu 05/01/2027");
});

test("egg events say exactly what changes", () => {
  const [legend, speed, species] = gameNotices({ paused: false, nextReset: null, events: [event("l", ...on, 2, { kind: "EGG_LEGEND" }), event("s", ...on, 2, { kind: "EGG_SPEED" }), event("p", ...on, 3, { kind: "EGG_SPECIES", species: "cuuvi" })] }, now);
  expect(legend).toMatchObject({ tone: "eggLegend", tag: "SỰ KIỆN TRỨNG · ĐANG DIỄN RA", fact: "Trứng ngẫu nhiên ra Huyền thoại: 2% → 4%", cta: "shop" });
  expect(speed).toMatchObject({ tone: "eggSpeed", fact: "Mỗi bài làm trứng ấm thêm 2° thay vì 1°", cta: "work" });
  expect(species).toMatchObject({ tone: "eggSpecies", fact: "Cửu Vĩ Thiên Hồ: 16,7% → 37,5% trong trứng cùng độ hiếm mua dịp này (trừ Trứng tuần)", species: "cuuvi", cta: "shop" });
});

test("a rank pause comes first; the countdown is in days, hours and minutes", () => {
  expect(gameNotices({ paused: true, nextReset: null, events: [] }, now).map((n) => n.id)).toEqual(["paused"]);
  expect(countdown("2026-12-26T18:30:00+07:00", now)).toEqual([["01", "ngày"], ["06", "giờ"], ["30", "phút"]]);
  expect(countdown("2026-12-25T11:00:00+07:00", now)).toBeNull();
});

test("a promotion series says what wins it and what ends it, and comes back after each game", () => {
  const series = { tierKey: "lb", division: 1, lp: 2200, inSeries: true, seriesWins: 1, seriesLosses: 2, seriesGames: 5 };
  const [notice] = gameNotices({ paused: false, series }, now);
  expect(notice).toMatchObject({ id: "series:lb:5:1-2", badge: ["1–2", "CHUỖI"], title: "Thắng 3 trong 5 bài để lên Kim cương 4", cta: "work" });
  expect(notice.text).toBe("Đã thắng 1, thua 2. Thắng thêm 2 bài là lên Kim cương 4. Thua thêm 1 bài là rớt chuỗi, XP về nửa thanh.");
  const [three] = gameNotices({ paused: false, series: { ...series, tierKey: "bk", seriesLosses: 0, seriesGames: 3 } }, now);
  expect(three.text).toBe("Đã thắng 1, thua 0. Thắng thêm 1 bài là lên Lục bảo 4. Thua thêm 2 bài là rớt chuỗi, XP về nửa thanh.");
  expect(gameNotices({ paused: false, series: { ...series, inSeries: false } }, now)).toEqual([]);
  expect(gameNotices({ paused: true, series }, now).map((n) => n.id)).toEqual(["paused"]);
});
