import { describe, expect, it } from "vitest";

import { canChi, newYearLine } from "./new-year-lines";

const DAYS: [string, Date, string][] = [
  ["27/12", new Date(2026, 11, 27), "Uống nước nhớ nguồn."],
  ["28/12", new Date(2026, 11, 28), "Có công mài sắt, có ngày nên kim."],
  ["29/12", new Date(2026, 11, 29), "Đi một ngày đàng, học một sàng khôn."],
  ["30/12", new Date(2026, 11, 30), "Có chí thì nên."],
  ["31/12", new Date(2026, 11, 31, 23, 59), "Ăn quả nhớ kẻ trồng cây."],
  ["1/1", new Date(2027, 0, 1), "Năm mới bình an, vạn sự như ý."],
  ["2/1", new Date(2027, 0, 2), "Chúc thầy trò năm mới bình an, học hành tấn tới."],
  ["3/1", new Date(2027, 0, 3), "Chúc thầy cô mạnh khỏe, các em chăm ngoan, học giỏi."],
  ["25 Chạp", new Date(2027, 1, 1), "Vạn sự như ý."],
  ["26 Chạp", new Date(2027, 1, 2), "An khang thịnh vượng."],
  ["27 Chạp", new Date(2027, 1, 3), "Năm mới bình an."],
  ["28 Chạp", new Date(2027, 1, 4), "Ba ngày Tết, bảy ngày xuân."],
  ["29 Chạp", new Date(2027, 1, 5), "Cung chúc tân xuân."],
  ["mùng 1", new Date(2027, 1, 6), "Năm năm xuân như ý, tuổi tuổi ngày bình an."],
  ["mùng 2", new Date(2027, 1, 7), "Chúc Tết đến trăm điều như ý, mừng xuân sang vạn sự thành công."],
  ["mùng 3", new Date(2027, 1, 8, 23, 59), "Mồng một Tết cha, mồng hai Tết mẹ, mồng ba Tết thầy."],
];

describe("one line a day", () => {
  it.each(DAYS)("%s", (_, date, line) => expect(newYearLine(date)).toBe(line));

  it("covers 16 days with 16 different lines", () => expect(new Set(DAYS.map(([, date]) => newYearLine(date))).size).toBe(16));

  it.each([new Date(2026, 11, 26, 23, 59), new Date(2027, 0, 4), new Date(2027, 0, 31, 23, 59), new Date(2027, 1, 9)])("has none just outside: %s", (date) => {
    expect(newYearLine(date)).toBeUndefined();
  });

  it("names the lunar year", () => {
    expect(canChi(2027)).toBe("Đinh Mùi");
    expect(canChi(2028)).toBe("Mậu Thân");
  });
});
