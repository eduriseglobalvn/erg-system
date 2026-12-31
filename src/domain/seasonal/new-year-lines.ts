/* One line a day under the greeting. Apart from new-year-season so only the lazy seasonal chunks carry the words. */
import { lunarOffset } from "./lunar-new-year";

/** By calendar days: 5 left to 1 left, then the 1st, 2nd and 3rd day. */
const SOLAR = [
  "Uống nước nhớ nguồn.",
  "Có công mài sắt, có ngày nên kim.",
  "Đi một ngày đàng, học một sàng khôn.",
  "Có chí thì nên.",
  "Ăn quả nhớ kẻ trồng cây.",
  "Năm mới bình an, vạn sự như ý.",
  "Chúc thầy trò năm mới bình an, học hành tấn tới.",
  "Chúc thầy cô mạnh khỏe, các em chăm ngoan, học giỏi.",
];
/** 25 Chạp to mùng 3. */
const LUNAR = [
  "Vạn sự như ý.",
  "An khang thịnh vượng.",
  "Năm mới bình an.",
  "Ba ngày Tết, bảy ngày xuân.",
  "Cung chúc tân xuân.",
  "Năm năm xuân như ý, tuổi tuổi ngày bình an.",
  "Chúc Tết đến trăm điều như ý, mừng xuân sang vạn sự thành công.",
  "Mồng một Tết cha, mồng hai Tết mẹ, mồng ba Tết thầy.",
];

export function newYearLine(date: Date): string | undefined {
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 11 && day >= 27) return SOLAR[day - 27];
  if (month === 0 && day <= 3) return SOLAR[4 + day];
  const offset = lunarOffset(date);
  return offset === null ? undefined : LUNAR[offset + 5];
}

const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];

/** The name of the lunar year that begins in `year`: 2027 is Đinh Mùi. */
export const canChi = (year: number) => `${CAN[(year - 4) % 10]} ${CHI[(year - 4) % 12]}`;
