import { describe, expect, it } from "vitest";

import type { SchoolPunchToday } from "../../api/timekeeping-types";
import { schoolPunchState } from "./school-punch-state";

const at = (time: string) => `2027-01-06T${time}:00+07:00`;
const SITE = { id: "st1", name: "Cổng chính", lat: 21, lng: 105.8, radiusM: 150 };
const BASE: SchoolPunchToday = {
  schoolId: "s1", schoolName: "Cơ sở A", sites: [SITE],
  periodStart: at("14:00"), periodEnd: at("15:30"), inOpensAt: at("13:00"), inClosesAt: at("15:30"), outOpensAt: at("15:30"), outClosesAt: at("16:30"),
  nextDirection: "IN", lateMinutesIfNow: 0,
};
const HERE = { lat: 21, lng: 105.8, accuracyM: 20, at: 0 };
const state = (school: Partial<SchoolPunchToday> = {}, over: Partial<Parameters<typeof schoolPunchState>[0]> = {}) =>
  schoolPunchState({ school: { ...BASE, ...school }, geo: HERE, geoError: null, online: true, maxAccuracyM: 100, ...over });

describe("schoolPunchState", () => {
  it("offers the punch inside the zone", () => {
    expect(state()).toMatchObject({ message: "Trong vùng Cổng chính · cách 0 m", tone: "success", button: { label: "Chấm vào tại trường", disabled: false }, late: "", inText: "Chưa chấm", outText: "Chưa chấm" });
  });

  it("warns that the punch will be late, from the server's minutes only", () => {
    expect(state({ lateMinutesIfNow: 5 }).late).toBe("Đã qua giờ vào tiết 14:00, lượt này sẽ ghi trễ");
  });

  it.each([
    ["NOT_OPEN_YET", "IN", "Chấm vào mở từ 13:00", true],
    ["NOT_OPEN_YET", "OUT", "Chấm ra mở từ 15:30", true],
    ["PERIOD_LOCKED", "IN", "Kỳ công đã chốt, không chấm được", true],
    ["NO_SITE", "IN", "Trường chưa có địa điểm chấm công", true],
    ["WINDOW_CLOSED", "IN", "Đã hết giờ chấm vào", false],
    ["WINDOW_CLOSED", undefined, "Đã hết giờ chấm ra", false],
  ] as const)("says why it is blocked (%s %s)", (blockCode, nextDirection, message, hasButton) => {
    const view = state({ blockCode, nextDirection });
    expect(view.message).toBe(message);
    expect(view.button?.disabled).toBe(hasButton ? true : undefined);
    expect(view.wantsGps).toBe(false);
  });

  it.each([
    ["denied", "Bật quyền vị trí cho trình duyệt để chấm công", true],
    ["timeout", "Lấy vị trí quá lâu, ra chỗ thoáng rồi thử lại", true],
    ["unavailable", "Không đọc được vị trí, kiểm tra GPS rồi thử lại", true],
    ["insecure", "Cần mở trang bằng HTTPS để lấy vị trí", false],
  ] as const)("explains a location failure (%s)", (geoError, message, retry) => {
    const view = state({}, { geo: null, geoError });
    expect(view.message).toBe(message);
    expect(view.retryGps).toBe(retry);
    if (!retry) expect(view.button?.disabled).toBe(true);
  });

  it("waits for a fix, refuses a weak one and one outside the radius", () => {
    expect(state({}, { geo: null }).message).toBe("Đang xác định vị trí…");
    expect(state({}, { geo: { ...HERE, accuracyM: 101 } })).toMatchObject({ message: "GPS chưa chính xác (±101 m), ra chỗ thoáng rồi thử lại", button: { disabled: true } });
    const far = state({}, { geo: { ...HERE, lat: 21.01 } });
    expect(far.message).toBe("Ngoài vùng Cổng chính · cách 1112 m (tối đa 150 m)");
    expect(far.button?.disabled).toBe(true);
  });

  it("accepts any site whose radius holds the phone, not only the nearest", () => {
    const near = { id: "st2", name: "Cổng phụ", lat: 21.0009, lng: 105.8, radiusM: 50 };
    const wide = { ...SITE, radiusM: 300 };
    expect(state({ sites: [near, wide] }, { geo: { ...HERE, lat: 21.0016 } }).button?.disabled).toBe(false);
  });

  it("needs the network", () => {
    expect(state({}, { online: false })).toMatchObject({ message: "Cần có mạng để chấm tại trường", button: { disabled: true }, wantsGps: false });
  });

  it("marks the check-out missing when the server says its window is over", () => {
    expect(state({ nextDirection: "OUT", blockCode: "WINDOW_CLOSED" })).toMatchObject({ inText: "Thiếu", outText: "Thiếu", message: "Đã hết giờ chấm ra", button: undefined });
    expect(state({ nextDirection: "IN", blockCode: "WINDOW_CLOSED" }).outText).toBe("Chưa chấm");
  });

  it("shows what was punched, and never calls a missing check-in complete", () => {
    const punched = { serverTime: at("14:05"), lateMinutes: 5 };
    expect(state({ in: punched, nextDirection: "OUT", blockCode: "NOT_OPEN_YET" }).inText).toBe("Đã vào lúc 14:05 · trễ 5 phút");
    expect(state({ in: punched, out: { serverTime: at("15:41") }, nextDirection: undefined, blockCode: "ALREADY_OUT" }))
      .toMatchObject({ message: "Đã chấm đủ tại trường · 14:05 – 15:41", button: undefined });
    expect(state({ out: { serverTime: at("15:41") }, nextDirection: undefined, blockCode: "ALREADY_OUT" }))
      .toMatchObject({ message: "Đã chấm ra lúc 15:41 · thiếu lượt vào", tone: "warning", inText: "Thiếu" });
    expect(state({ nextDirection: "OUT" })).toMatchObject({ inText: "Thiếu", button: { label: "Chấm ra tại trường" } });
  });
});
