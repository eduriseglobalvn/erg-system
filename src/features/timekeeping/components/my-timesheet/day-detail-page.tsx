import AttachFileIcon from "@mui/icons-material/AttachFile";
import CalculateIcon from "@mui/icons-material/Calculate";
import CloseIcon from "@mui/icons-material/Close";
import EditDocumentIcon from "@mui/icons-material/EditDocument";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { MobileBottomSheet } from "@/features/lms/mobile/components/mobile-bottom-sheet";
import { useTimekeepingPath } from "@/features/timekeeping/components/timekeeping-paths";
import { TimekeepingBackBar } from "../timekeeping-page";
import { timingText } from "../requests/request-model";
import { useRequestsNav } from "../requests/use-requests-nav";
import { usePendingExplanation, useTimingExplanation } from "../../api/timekeeping-request-query";
import { useTimekeepingDay, useTimekeepingMonth } from "../../api/timekeeping-query";
import type { DayDetailView } from "../../api/timekeeping-types";
import { dayCodeFor } from "../../model/day-codes";
import { CardRow, PunchCard } from "../punch/punch-card";
import { hhmm, longDate } from "../punch/punch-format";
import { PunchRow } from "./punch-row";
import { PendingExplanationNote } from "./pending-explanation-note";
import { MISSING_TITLE, unitsVi } from "./timesheet-summary";

function Detail({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <CardRow icon={icon} sx={{ minHeight: 56 }}>
      <Typography variant="subtitle2">{title}</Typography>
      <Typography color="text.secondary" component="div" variant="caption">{text}</Typography>
    </CardRow>
  );
}

function teachingSummary(day: DayDetailView): string {
  const periods = [...(day.periods ?? [])].sort((a, b) => (a.end ?? "").localeCompare(b.end ?? ""));
  const last = periods[periods.length - 1];
  if (!last) return "Không có tiết dạy";
  return `${periods.length} tiết · tiết cuối ${last.className ?? ""} kết thúc ${hhmm(last.end)}`.replace("  ", " ");
}

function provisionalText(day: DayDetailView): string {
  const full = unitsVi(day.shift?.workUnits ?? 1);
  return day.status === "MISSING_PUNCH"
    ? `Công tạm tính ${unitsVi(day.units)} / ${full} công · đủ ${full} khi giải trình được duyệt`
    : `Công ${unitsVi(day.units)} / ${full} công`;
}

type DayProps = { date: string };

/** Status chip and shift under the G05 title; shared by the page header and the phone sheet header. */
export function DayStatusLine({ date }: DayProps) {
  const { data: day } = useTimekeepingDay(date);
  const code = day?.status ? dayCodeFor(day.status, day.leaveKind) : null;
  const shift = day?.shift ? `${day.shift.name ?? ""} ${hhmm(day.shift.start)} – ${hhmm(day.shift.end)}`.trim() : "";
  if (!code && !shift) return null;
  return (
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, mt: 0.75 }}>
      {code ? <ErgStatusChip label={day?.status === "MISSING_PUNCH" && day.missing ? MISSING_TITLE[day.missing] : code.label} tone={code.tone} /> : null}
      {shift ? <Typography color="text.secondary" variant="caption">{shift}</Typography> : null}
    </Box>
  );
}

type DayDetailBodyProps = DayProps & {
  /** The phone sheet sits over G04, whose missing-day card already owns the page's contained button. */
  explainVariant?: "contained" | "outlined";
};

/** G05 content below the title: punches, teaching summary, evidence and the explanation entry. */
export function DayDetailBody({ date, explainVariant = "contained" }: DayDetailBodyProps) {
  const { data: day, isError, refetch } = useTimekeepingDay(date);
  const { data: month, isPending: monthPending } = useTimekeepingMonth(date.slice(0, 7));
  const pending = usePendingExplanation(date);
  const nav = useRequestsNav();

  const explainable = day?.status === "MISSING_PUNCH";
  const timing = useTimingExplanation(date);
  const lateOrEarly = day?.status === "LATE_EARLY" ? timingText(timing.openMinutes(day)) : "";
  const timingRequest = day?.status === "LATE_EARLY" ? timing.sent.find((r) => r.status === "PENDING") ?? timing.sent[0] : undefined;
  const locked = Boolean(month?.locked);
  const remaining = day?.explanationsRemaining ?? 0;
  const blockedText = locked ? "Kỳ công đã chốt, không thể giải trình." : remaining <= 0 ? "Đã hết lượt giải trình trong tháng." : null;

  if (isError) {
    return <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được chi tiết ngày." title="Có lỗi xảy ra" />;
  }
  if (!day) return <ErgSkeleton height={240} />;
  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <PunchCard sx={{ p: 0 }}>
        <PunchRow dayPunch={day.in} label="Vào" lateMinutes={day.lateMinutes} />
        <PunchRow dayPunch={day.out} earlyMinutes={day.earlyMinutes} label="Ra" missing={day.missing === "OUT"} missingReason={day.missingReason} />
        <Detail icon={<MenuBookIcon color="primary" />} text={teachingSummary(day)} title="Lịch dạy" />
        <Detail icon={<CalculateIcon />} text={provisionalText(day)} title={day.status === "MISSING_PUNCH" ? "Công tạm tính" : "Công"} />
      </PunchCard>
      {(day.periods?.length ?? 0) > 0 ? (
        <Box sx={{ display: "grid", gap: 1 }}>
          <Typography color="text.secondary" component="h2" variant="overline">Minh chứng</Typography>
          <PunchCard sx={{ p: 0 }}>
            <Detail icon={<AttachFileIcon />} text={`Lịch dạy ${day.shift?.name?.toLowerCase() ?? "trong ngày"}`} title="Minh chứng tự đính kèm" />
          </PunchCard>
          {explainable && !blockedText && !pending.request?.id ? (
            <Typography color="text.secondary" variant="caption">{`Còn ${remaining} lượt giải trình trong tháng`}</Typography>
          ) : null}
        </Box>
      ) : null}
      {explainable && !monthPending && !pending.loading ? (
        pending.request?.id ? (
          <PendingExplanationNote onOpen={() => nav.toDetail(pending.request?.id as string)} />
        ) : blockedText ? (
          <Typography color="text.secondary" variant="body2">{blockedText}</Typography>
        ) : (
          <ErgButton fullWidth onClick={() => nav.toForm("explanation", date)} size="large" startIcon={<EditDocumentIcon />} variant={explainVariant}>Giải trình chấm công</ErgButton>
        )
      ) : null}
      {timingRequest ? <PendingExplanationNote approved={timingRequest.status === "APPROVED"} onOpen={() => nav.toDetail(timingRequest.id as string)} /> : null}
      {lateOrEarly && !monthPending && !timing.loading ? (
        locked ? <Typography color="text.secondary" variant="body2">Kỳ công đã chốt, không thể giải trình.</Typography>
          : <ErgButton fullWidth onClick={() => nav.toForm("explanation", date)} size="large" startIcon={<EditDocumentIcon />} variant={explainVariant}>{`Giải trình: ${lateOrEarly.toLocaleLowerCase("vi-VN")}`}</ErgButton>
      ) : null}
    </Box>
  );
}

/** G05 as a page (tablet). Back returns to the month of that day. */
export function DayDetailPage({ date }: DayProps) {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)", maxWidth: 720, mx: "auto", px: { xs: 2, sm: 3 }, py: 2 }}>
      <TimekeepingBackBar
        backLabel="Quay lại bảng công"
        onBack={() => void navigate({ href: toPath(`/timekeeping/timesheet?period=${date.slice(0, 7)}`) })}
        subtitle={<DayStatusLine date={date} />}
        title={longDate(date)}
      />
      <DayDetailBody date={date} />
    </Box>
  );
}

/** G05 on wide screens: the same content in the side column of G04, next to the calendar. */
export function DayDetailPanel({ date }: DayProps) {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  return (
    <Box aria-label={longDate(date)} component="section" sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" variant="h5">{longDate(date)}</Typography>
          <DayStatusLine date={date} />
        </Box>
        <ErgIconButton label="Đóng chi tiết ngày" onClick={() => void navigate({ href: toPath(`/timekeeping/timesheet?period=${date.slice(0, 7)}`), replace: true })} size="small"><CloseIcon /></ErgIconButton>
      </Box>
      <DayDetailBody date={date} />
    </Box>
  );
}

/** G05 on phones: the same content as a bottom sheet over G04; closing returns to that day's month. */
export function DayDetailSheet({ date }: DayProps) {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  const close = () => void navigate({ href: toPath(`/timekeeping/timesheet?period=${date.slice(0, 7)}`), replace: true });
  return (
    <MobileBottomSheet description={<DayStatusLine date={date} />} onOpenChange={(open) => { if (!open) close(); }} open title={longDate(date)}>
      <DayDetailBody date={date} explainVariant="outlined" />
    </MobileBottomSheet>
  );
}
