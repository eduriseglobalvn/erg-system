import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { useTimekeepingPath } from "@/features/timekeeping/components/timekeeping-paths";
import { timekeepingKeys, useTimekeepingToday } from "../../api/timekeeping-query";
import type { PunchInput, PunchResult } from "../../api/timekeeping-types";
import { useGeolocation } from "../../hooks/use-geolocation";
import { useOnline } from "../../hooks/use-online";
import { useServerClock } from "../../hooks/use-server-clock";
import { useServerNow } from "../../hooks/use-server-now";
import { useRequestsNav } from "../requests/use-requests-nav";
import { forgetTap, rememberTap } from "../../api/lost-punches";
import { newIdempotencyKey } from "../../api/timekeeping-api";
import { FaceConsentDialog } from "./face-consent-dialog";
import { OfflineTap } from "./offline-tap";
import { PunchCameraFrame } from "./punch-camera-frame";
import { buildPunchChecks, isOutsideZone } from "./punch-checks";
import { PunchChecksList } from "./punch-checks-list";
import { hms } from "./punch-format";
import { PunchSuccessView } from "./punch-success-view";
import { PunchTimingDialog } from "./punch-timing-dialog";
import { useLostPunch, usePunchAttempt } from "./use-punch-attempt";
import { usePunchEvidence } from "./use-punch-evidence";
import { useSingleFlight } from "./use-single-flight";

/** G02: the checks the server asks for (location, photo), then the punch. G03 replaces the page body once it succeeds. */
export function PunchVerifyPage() {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  const online = useOnline();
  const clock = useServerClock();
  const serverNow = useServerNow(clock.now);
  const { data: today, refetch } = useTimekeepingToday();
  const geo = useGeolocation();
  const requestGps = geo.request;
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<PunchResult | null>(null);
  const lost = useLostPunch(today);
  const done = result ?? lost.stored;
  const evidence = usePunchEvidence(today, Boolean(done));
  const { live: liveCamera, needsConsent, needsFace, photo } = evidence;
  const attempt = usePunchAttempt(evidence.revokeConsent);
  const requests = useRequestsNav();
  const goHome = () => void navigate({ href: toPath("/timekeeping") });
  const go = (href: string) => void navigate({ href });
  const needsGps = today?.locationRequired === true;

  useEffect(() => {
    if (needsGps) requestGps();
  }, [needsGps, requestGps]);

  const punching = useSingleFlight();
  const client = useQueryClient();
  // Leaving the page ("Quay lại") abandons a punch that has not been sent yet.
  const onScreen = useRef(true);
  const tapKey = useRef<string | null>(null); // the tap kept while the server could not even be asked
  useEffect(() => {
    onScreen.current = true;
    return () => { onScreen.current = false; };
  }, []);

  if (done) {
    return (
      <>
        <PunchSuccessView onDone={() => { lost.clear(); goHome(); }} onNavigate={go} result={done} shiftName={today?.shift?.name} />
        <PunchTimingDialog onExplain={(date) => { lost.clear(); requests.toForm("explanation", date); }} result={done} />
      </>
    );
  }

  const direction = today?.nextDirection ?? "IN";
  const verb = direction === "IN" ? "vào" : "ra";
  const outside = today && needsGps ? isOutsideZone(today, geo.reading) : false;
  const rows = today ? buildPunchChecks({ today, geo: geo.reading, geoError: geo.error, photo, serverNow, clockReady: clock.ready }) : [];
  const waitingForGps = needsGps && !geo.reading;
  const waitingForPhoto = needsFace && !photo && !liveCamera;
  const blocked = !online || !today || Boolean(today.blockCode) || !today.nextDirection || needsConsent || punching.running || waitingForGps || waitingForPhoto
    || rows.some((row) => row.state === "fail") || (outside && !reason.trim());

  const runPunch = async () => {
    if (!today) return;
    setNotice(null);
    // Never send from an old screen (another day, a closed window): ask first, and let the teacher tap again if it moved.
    // A cancelled check resolves with the old data and no error: only a new answer from the server counts.
    const answers = () => client.getQueryState(timekeepingKeys.today)?.dataUpdateCount ?? 0;
    const before = answers();
    const { data: fresh, error } = await refetch();
    if (!onScreen.current) return;
    if (error || !fresh || answers() === before) {
      tapKey.current ??= newIdempotencyKey();
      rememberTap(direction, tapKey.current);
      setNotice("Không kết nối được máy chủ, chưa gửi lượt chấm. Bấm lại để thử lại. Giờ bấm đã được ghi lại trên máy.");
      return;
    }
    const moved = (fresh.nextDirection ?? "IN") !== direction || !fresh.nextDirection;
    if (fresh.date !== today.date || moved || fresh.blockCode) {
      setNotice("Trạng thái chấm công vừa thay đổi. Kiểm tra lại rồi bấm chấm.");
      return;
    }
    const taken = await evidence.take(attempt.isRetry(fresh.date ?? "", direction));
    if (!taken || !onScreen.current) return;
    const input: PunchInput = { direction, mockReported: false, photo: taken.photo ?? undefined, reason: outside ? reason.trim() : undefined };
    if (needsGps && geo.reading) Object.assign(input, { lat: geo.reading.lat, lng: geo.reading.lng, accuracyM: geo.reading.accuracyM });
    const sent = await attempt.submit(input, fresh.date ?? "");
    if (sent) {
      if (tapKey.current) forgetTap(tapKey.current);
      evidence.stop();
      setResult(sent);
    }
  };

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", maxWidth: 480, mx: "auto", px: { xs: 2, sm: 3 }, py: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, ml: -1 }}>
        <ErgIconButton label="Quay lại" onClick={goHome}><ArrowBackIcon /></ErgIconButton>
        <Typography component="h1" sx={{ flex: 1, minWidth: 0 }} variant="h4">{needsGps || needsFace ? `Xác thực chấm ${verb}` : `Xác nhận chấm ${verb}`}</Typography>
        <Typography color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }} variant="caption">{clock.ready ? hms(serverNow).slice(0, 5) : ""}</Typography>
      </Box>
      {needsFace ? <PunchCameraFrame {...evidence.frameProps} /> : null}
      <PunchChecksList rows={rows} />
      {geo.error === "timeout" || geo.error === "unavailable" ? (
        <Button onClick={requestGps} variant="outlined">
          Thử lại vị trí
        </Button>
      ) : null}
      {outside ? (
        <ErgTextField label="Lý do chấm ngoài vùng" multiline onChange={(e) => setReason(e.target.value)} required value={reason} />
      ) : null}
      {notice ? <Alert severity="warning">{notice}</Alert> : null}
      {attempt.error ? <Alert severity="error">{attempt.error}</Alert> : null}
      {today?.blockReason && today.blockReason !== attempt.error ? <Alert severity="info">{today.blockReason}</Alert> : null}
      {!online ? <><Alert severity="warning">Cần có mạng để chấm công</Alert><OfflineTap direction={direction} /></> : null}
      <ErgButton disabled={blocked} fullWidth loading={punching.running} onClick={() => void punching.run(runPunch)} size="large" startIcon={liveCamera ? <PhotoCameraIcon /> : undefined} variant="contained">
        {liveCamera ? `Chụp & chấm ${verb}` : `Chấm ${verb}`}
      </ErgButton>
      {/* A missing IN is explained from the day after, once the day has its OUT; today it can only be a leave or business trip. */}
      <Button onClick={() => (today?.in ? requests.toForm("explanation") : requests.toPicker())} variant="text">
        {today?.in ? "Không chấm được? Gửi giải trình" : "Không chấm được? Gửi đơn nghỉ phép hoặc công tác"}
      </Button>
      <FaceConsentDialog
        loading={evidence.consenting}
        onAccept={evidence.accept}
        onDecline={goHome}
        open={needsConsent && Boolean(today)}
      />
    </Box>
  );
}
