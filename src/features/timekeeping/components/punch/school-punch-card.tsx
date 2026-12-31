import LocationOnIcon from "@mui/icons-material/LocationOn";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { SchoolPunchToday } from "../../api/timekeeping-types";
import { useGeolocation } from "../../hooks/use-geolocation";
import { PunchCard } from "./punch-card";
import { DEFAULT_MAX_ACCURACY_M } from "./punch-checks";
import { hhmm } from "./punch-format";
import { schoolBlockId, schoolPunchState } from "./school-punch-state";
import { StatusLine } from "./status-line";
import { useSchoolPunch } from "./use-school-punch";

type Props = {
  school: SchoolPunchToday;
  date: string;
  online: boolean;
  maxAccuracyM?: number;
  /** The daily punch has nothing to press and no earlier school block does: this one holds the page's action. */
  primary: boolean;
};

/** «Tại trường X» (#584): punched right here with the phone's location, no photo. Separate from the daily punch. */
export function SchoolPunchCard({ school, date, online, maxAccuracyM = DEFAULT_MAX_ACCURACY_M, primary }: Props) {
  const geo = useGeolocation();
  const { request: requestGps, stop: stopGps } = geo;
  const { submit, error, isPending } = useSchoolPunch();
  const view = schoolPunchState({ school, geo: geo.reading, geoError: geo.error, online, maxAccuracyM });
  useEffect(() => {
    if (!view.wantsGps) return;
    requestGps();
    // Locked in one place and opened in another: ask where the phone is now.
    const again = () => { if (document.visibilityState === "visible") requestGps(); };
    document.addEventListener("visibilitychange", again);
    return () => {
      document.removeEventListener("visibilitychange", again);
      stopGps();
    };
  }, [view.wantsGps, requestGps, stopGps]);

  // Only about the punch still on offer: not one the server has recorded or moved past.
  const current = error && error.date === date && error.direction === school.nextDirection && !(error.direction === "OUT" ? school.out : school.in);
  const failed = current ? error.message : "";
  const title = `Tại trường ${school.schoolName ?? ""}`.trim();
  const press = () => {
    if (!geo.reading || !school.nextDirection) return;
    const { lat, lng, accuracyM } = geo.reading;
    submit(date, { schoolId: school.schoolId, direction: school.nextDirection, lat, lng, accuracyM, mockReported: false });
  };

  return (
    <PunchCard aria-label={title} component="section" id={schoolBlockId(school.schoolId)} sx={{ display: "grid", gap: 1.25 }}>
      <Box>
        <Typography component="h2" sx={{ overflowWrap: "anywhere" }} variant="h6">{title}</Typography>
        <Typography color="text.secondary" variant="body2">{`Tiết ${hhmm(school.periodStart)}–${hhmm(school.periodEnd)}`}</Typography>
      </Box>
      <Box component="dl" sx={{ columnGap: 2, display: "grid", gridTemplateColumns: "auto 1fr", m: 0, rowGap: 0.5 }}>
        <Typography color="text.secondary" component="dt" variant="body2">{`Chấm vào từ ${hhmm(school.inOpensAt)}`}</Typography>
        <Typography component="dd" sx={{ m: 0, textAlign: "right" }} variant="body2">{view.inText}</Typography>
        <Typography color="text.secondary" component="dt" variant="body2">{`Chấm ra ${hhmm(school.outOpensAt)}–${hhmm(school.outClosesAt)}`}</Typography>
        <Typography component="dd" sx={{ m: 0, textAlign: "right" }} variant="body2">{view.outText}</Typography>
      </Box>
      <StatusLine icon={LocationOnIcon} text={view.message} tone={view.tone} />
      {view.late ? <Typography color="text.secondary" variant="body2">{view.late}</Typography> : null}
      {failed ? <Typography color="error" role="alert" variant="body2">{failed}</Typography> : null}
      {view.retryGps ? <ErgButton onClick={requestGps} variant="outlined">Thử lại vị trí</ErgButton> : null}
      {view.button ? (
        <ErgButton disabled={view.button.disabled} loading={isPending} onClick={press} sx={{ minHeight: 44 }} variant={primary ? "contained" : "outlined"}>{view.button.label}</ErgButton>
      ) : null}
    </PunchCard>
  );
}
