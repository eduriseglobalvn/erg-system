import type { SchoolPunchToday } from "../../api/timekeeping-types";
import type { GeoError, GeoReading } from "../../hooks/use-geolocation";
import { geoErrorDetail, nearestSite } from "./punch-checks";
import type { TkTone } from "./punch-card";
import { hhmm } from "./punch-format";

type Input = { school: SchoolPunchToday; geo: GeoReading | null; geoError: GeoError | null; online: boolean; maxAccuracyM: number };

type SchoolPunchState = {
  message: string;
  tone: TkTone;
  /** Absent once nothing is left to press. */
  button?: { label: string; disabled: boolean };
  /** The location is asked for only while a punch is open. */
  wantsGps: boolean;
  retryGps: boolean;
  late: string;
  inText: string;
  outText: string;
};

/** Where the page scrolls when a reminder or a push notification opens it. */
export const SCHOOL_BLOCK_ID = "tai-truong";
/** One school's card; the popup and the push link name it in their hash. */
export const schoolBlockId = (schoolId?: string) => `${SCHOOL_BLOCK_ID}-${schoolId ?? ""}`;

/** The site that holds the phone (the server accepts any), else the nearest one. */
function siteFor(sites: SchoolPunchToday["sites"], geo: GeoReading) {
  const holds = (near: ReturnType<typeof nearestSite>) => near !== null && near.distanceM <= (near.site.radiusM ?? 0);
  const near = nearestSite(sites?.filter((site) => holds(nearestSite([site], geo))), geo) ?? nearestSite(sites, geo);
  return near && { ...near, inside: holds(near) };
}

/** What one «Tại trường» block says and offers. The server decides the day, the windows and the lateness. */
export function schoolPunchState({ school, geo, geoError, online, maxAccuracyM }: Input): SchoolPunchState {
  const { in: checkIn, out, nextDirection, blockCode } = school;
  // Once the server has moved on to OUT (or closed the day) a check-in that is not there never will be.
  const inPassed = Boolean(out) || nextDirection === "OUT" || blockCode === "WINDOW_CLOSED";
  const inText = checkIn
    ? [`Đã vào lúc ${hhmm(checkIn.serverTime)}`, (checkIn.lateMinutes ?? 0) > 0 ? `trễ ${checkIn.lateMinutes} phút` : ""].filter(Boolean).join(" · ")
    : inPassed ? "Thiếu" : "Chưa chấm";
  const outText = out ? `Đã ra lúc ${hhmm(out.serverTime)}` : blockCode === "WINDOW_CLOSED" && nextDirection !== "IN" ? "Thiếu" : "Chưa chấm";
  const base = { wantsGps: false, retryGps: false, late: "", inText, outText };
  const say = (message: string, tone: TkTone, button?: SchoolPunchState["button"]): SchoolPunchState => ({ ...base, message, tone, button });

  if (out) {
    return checkIn
      ? say(`Đã chấm đủ tại trường · ${hhmm(checkIn.serverTime)} – ${hhmm(out.serverTime)}`, "success")
      : say(`Đã chấm ra lúc ${hhmm(out.serverTime)} · thiếu lượt vào`, "warning");
  }
  const direction = nextDirection ?? (checkIn ? "OUT" : "IN");
  const verb = direction === "OUT" ? "ra" : "vào";
  const label = `Chấm ${verb} tại trường`;
  const locked = { label, disabled: true };
  if (blockCode === "WINDOW_CLOSED") return say(`Đã hết giờ chấm ${nextDirection === "IN" ? "vào" : "ra"}`, "neutral");
  if (!nextDirection && !blockCode) return say("Không còn lượt chấm tại trường", "neutral");
  if (!online) return say("Cần có mạng để chấm tại trường", "error", locked);
  if (blockCode === "NOT_OPEN_YET") return say(`Chấm ${verb} mở từ ${hhmm(direction === "OUT" ? school.outOpensAt : school.inOpensAt)}`, "neutral", locked);
  if (blockCode === "PERIOD_LOCKED") return say("Kỳ công đã chốt, không chấm được", "neutral", locked);
  if (blockCode === "NO_SITE") return say("Trường chưa có địa điểm chấm công", "warning", locked);
  if (blockCode) return say(school.blockReason ?? "Chưa chấm được", "neutral", locked);

  const open = { ...base, wantsGps: true };
  if (geoError) return { ...open, message: geoErrorDetail(geoError), tone: "error", button: locked, retryGps: geoError !== "insecure" };
  if (!geo) return { ...open, message: "Đang xác định vị trí…", tone: "neutral", button: locked };
  const near = siteFor(school.sites, geo);
  if (!near) return { ...open, message: "Trường chưa có địa điểm chấm công", tone: "warning", button: locked };
  if (geo.accuracyM > maxAccuracyM) return { ...open, message: `GPS chưa chính xác (±${Math.round(geo.accuracyM)} m), ra chỗ thoáng rồi thử lại`, tone: "warning", button: locked };
  const name = near.site.name ?? "địa điểm chấm công";
  if (!near.inside) return { ...open, message: `Ngoài vùng ${name} · cách ${near.distanceM} m (tối đa ${near.site.radiusM ?? 0} m)`, tone: "warning", button: locked };
  return {
    ...open,
    message: `Trong vùng ${name} · cách ${near.distanceM} m`,
    tone: "success",
    button: { label, disabled: false },
    late: direction === "IN" && (school.lateMinutesIfNow ?? 0) > 0 ? `Đã qua giờ vào tiết ${hhmm(school.periodStart)}, lượt này sẽ ghi trễ` : "",
  };
}
