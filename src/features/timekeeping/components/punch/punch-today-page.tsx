import AddIcon from "@mui/icons-material/Add";
import FingerprintIcon from "@mui/icons-material/Fingerprint";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { useTimekeepingPath } from "@/features/timekeeping/components/timekeeping-paths";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { sendLostTaps } from "../../api/lost-punches";
import { useTimekeepingToday } from "../../api/timekeeping-query";
import type { TodayView } from "../../api/timekeeping-types";
import { useGeolocation, type GeoReading } from "../../hooks/use-geolocation";
import { useOnline } from "../../hooks/use-online";
import { useServerClock } from "../../hooks/use-server-clock";
import { useServerNow } from "../../hooks/use-server-now";
import { MonthStatsCard } from "../month-stats-card";
import { TimekeepingColumns, TimekeepingPage } from "../timekeeping-page";
import { useRequestsNav } from "../requests/use-requests-nav";
import { PunchCard, type TkTone } from "./punch-card";
import { geoErrorDetail, nearestSite } from "./punch-checks";
import { hhmm, hms, SCHOOL_BLOCK_ID, weekdayDateVi } from "./punch-format";
import { OfflineTap } from "./offline-tap";
import { useLostPunch } from "./use-punch-attempt";
import { TodayFacts } from "./today-facts";
import { SchoolPunchCard } from "./school-punch-card";
import { StatusLine } from "./status-line";
import { useRefetchAt } from "./use-school-punch";

function shiftLine(today: TodayView) {
  const shift = today.shift;
  if (!shift) return "Hôm nay không có ca làm việc";
  return `${shift.name ?? "Ca"} · ${hhmm(shift.start)} – ${hhmm(shift.end)}`;
}

function zoneStatus(today: TodayView, geo: GeoReading | null, geoError: string | null): { text: string; tone: TkTone } {
  if (geoError) return { text: geoErrorDetail(geoError), tone: "error" };
  if (!geo) return { text: "Đang xác định vị trí…", tone: "neutral" };
  const near = nearestSite(today.sites, geo);
  if (!near) return { text: "Trường chưa có địa điểm chấm công", tone: "warning" };
  const inside = near.distanceM <= (near.site.radiusM ?? 0);
  return { text: `${inside ? "Trong vùng" : "Ngoài vùng"} ${near.site.name ?? ""} · cách ${near.distanceM} m`, tone: inside ? "success" : "warning" };
}

/** Why the big button is disabled, or null when the teacher can punch. The window rules are the server's (`blockReason`). */
function blockedReason(today: TodayView | undefined, online: boolean): string | null {
  if (!online) return "Cần có mạng để chấm công";
  if (!today) return "Đang tải…";
  if (today.blockCode) return today.blockReason ?? "Chưa chấm công được";
  if (!today.nextDirection) return "Hôm nay không còn lượt chấm nào";
  return null;
}

/** G01: today's punch status and the entry to G02. */
export function PunchTodayPage() {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  const online = useOnline();
  const clock = useServerClock();
  const serverNow = useServerNow(clock.now);
  const { data: today, isError, refetch } = useTimekeepingToday();
  const geo = useGeolocation();
  const requestGps = geo.request;
  const needsGps = today?.locationRequired === true;
  useEffect(() => {
    if (needsGps) requestGps();
  }, [needsGps, requestGps]);

  // Covers the AMS portal too, where the teacher shell does not send them.
  useEffect(() => { if (online) void sendLostTaps(); }, [online]);

  const lost = useLostPunch(today);
  const requests = useRequestsNav();
  const go = (path: string) => void navigate({ href: toPath(path) });
  const blocked = blockedReason(today, online);
  const status = blocked && (today || !online)
    ? { text: blocked, tone: (online ? "neutral" : "error") as TkTone }
    : today && needsGps ? zoneStatus(today, geo.reading, geo.error) : null;
  // What the server offers. After OUT it offers nothing, and the button label comes from `today.out` instead.
  const direction = today?.nextDirection ?? "IN";
  // The extra punch at school (#584); absent or empty for everyone else, and then nothing below changes.
  const schools = today?.schoolPunches ?? [];
  useRefetchAt(today?.schoolPunches, clock.now, refetch);
  const primarySchool = blocked !== null && !lost.stored ? schools.findIndex((s) => s.nextDirection && !s.blockCode) : -1;
  const hasSchools = schools.length > 0;
  useEffect(() => {
    // The reminder and the push notification open the page at the card they are about; an unknown school, at the first.
    const hash = window.location.hash.slice(1);
    if (!hasSchools || !(hash === SCHOOL_BLOCK_ID || hash.startsWith(`${SCHOOL_BLOCK_ID}-`))) return;
    (document.getElementById(hash) ?? document.getElementById(SCHOOL_BLOCK_ID))?.scrollIntoView?.({ block: "start" });
  }, [hasSchools]);
  const time = clock.ready ? hms(serverNow) : "--:--:--";

  return (
    <TimekeepingPage
      // Phones reach it through the «Đơn từ» tab.
      actions={<ErgButton onClick={requests.toPicker} startIcon={<AddIcon />} sx={{ display: { xs: "none", md: "inline-flex" } }} variant="outlined">Tạo đơn</ErgButton>}
      section="today"
      title="Chấm công"
    >
      <TimekeepingColumns side={<MonthStatsCard onOpenTimesheet={() => go("/timekeeping/timesheet")} serverNow={serverNow} />}>
        <PunchCard sx={{ p: 0 }}>
          <Box sx={{ alignItems: "center", display: "grid", gap: { xs: 2.5, md: 3 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 220px" }, px: { xs: 2, md: 3 }, py: { xs: 2.5, md: 3.5 } }}>
            <Box sx={{ minWidth: 0, textAlign: { xs: "center", md: "left" } }}>
              {hasSchools ? <Typography component="h2" variant="h6">Công ngày</Typography> : null}
              <Typography color="text.secondary" variant="body2">{weekdayDateVi(serverNow)}</Typography>
              <Box component="p" sx={{ ...ergEnterpriseTokens.type.clock, fontVariantNumeric: "tabular-nums", m: 0, my: 0.5 }}>
                {time.slice(0, 5)}
                <Box component="span" sx={{ color: "text.disabled" }}>{time.slice(5)}</Box>
              </Box>
              <Typography color="text.secondary" variant="body2">{today ? shiftLine(today) : "Đang tải ca làm việc…"}</Typography>
            </Box>
            {lost.stored ? (
              // No punch button until this is closed: the next punch must not sit under the finger that just tapped.
              <Box sx={{ display: "grid", gap: 1.5 }}>
                <StatusLine icon={FingerprintIcon} text={`Đã chấm ${lost.stored.punch?.direction === "OUT" ? "ra" : "vào"} lúc ${hhmm(lost.stored.punch?.serverTime)}`} tone="success" />
                <ErgButton onClick={lost.clear} variant="contained">Xong</ErgButton>
              </Box>
            ) : isError && !today ? (
              <ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>
            ) : (
              <ErgButton
                disabled={blocked !== null}
                fullWidth
                onClick={() => go("/timekeeping/punch")}
                startIcon={<FingerprintIcon />}
                sx={{ borderRadius: `${ergEnterpriseTokens.radius.card}px`, minHeight: 56, typography: "h5" }}
                variant="contained"
              >
                {today?.out ? "Đã chấm ra" : direction === "IN" ? "Chấm vào" : "Chấm ra"}
              </ErgButton>
            )}
            {(status && !lost.stored) || (!online && !lost.stored && !today?.out) ? (
              <Box sx={{ display: "grid", gap: 1.5, gridColumn: "1 / -1" }}>
                {status ? <StatusLine icon={blocked ? InfoOutlinedIcon : LocationOnIcon} text={status.text} tone={status.tone} /> : null}
                {!online && !today?.out ? <OfflineTap direction={direction} /> : null}
              </Box>
            ) : null}
          </Box>
          {today ? <TodayFacts today={today} /> : null}
        </PunchCard>
        {hasSchools ? (
          <Box id={SCHOOL_BLOCK_ID} sx={{ display: "grid", gap: { xs: 1.5, md: 2 } }}>
            {schools.map((school, i) => <SchoolPunchCard date={today?.date ?? ""} key={school.schoolId} maxAccuracyM={today?.maxAccuracyM} online={online} primary={i === primarySchool} school={school} />)}
          </Box>
        ) : null}
      </TimekeepingColumns>
    </TimekeepingPage>
  );
}
