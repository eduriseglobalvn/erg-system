import { useState, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { formatDateTimeVi, formatTimeVi } from "@/domain/formatters/format-date";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { useCorrectDay, usePersonDay } from "../api/timekeeping-admin-query";
import type { DayRecord } from "../api/timekeeping-types";
import { unitsVi } from "../components/my-timesheet/timesheet-summary";
import { hhmm, longDate } from "../components/punch/punch-format";
import { requestErrorText, requestTimeText, requestTitle } from "../components/requests/request-model";
import { codeMeta, timingExcuse } from "../model/day-codes";
import { PUNCH_STATUS } from "./punch-status";

type PersonDayDialogProps = { userId: string; name: string; date: string; onClose: () => void };

const BLOCK_TEXT: Record<string, string> = {
  APPROVED_REQUEST: "Ngày này có đơn nghỉ hoặc công tác đã duyệt nên công tính theo đơn. Thu hồi đơn ở «Duyệt đơn» rồi mới sửa công được.",
  FUTURE_DAY: "Ngày này chưa tới.",
  NO_SHIFT: "Ngày này không có ca làm việc nên không có công để sửa.",
  PERIOD_LOCKED: "Kỳ công đã chốt. Bấm «Mở lại kỳ» trước khi sửa.",
};
const DIRECTION = { IN: "Vào", OUT: "Ra" } as const;

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <Box component="section" sx={{ borderTop: 1, borderColor: "divider", display: "grid", gap: 0.75, pt: 1.5 }}>
      <Typography component="h3" variant="subtitle2">{title}</Typography>
      {children}
    </Box>
  );
}

type Snapshot = { in?: string | null; out?: string | null; units?: string | null };

/** "Vào – · Ra 11:30 · 0,5 công" of a state kept in the log. */
function snapshotText(value: unknown): string {
  const s = (value ?? {}) as Snapshot;
  return `vào ${s.in ?? "–"}, ra ${s.out ?? "–"}, ${s.units ? unitsVi(Number(s.units)) : "0"} công`;
}

function CorrectForm({ onDone, record }: { onDone: () => void; record: DayRecord }) {
  const correct = useCorrectDay(record.userId as string, record.date as string);
  const before = { in: formatTimeVi(record.in), out: formatTimeVi(record.out) };
  const [times, setTimes] = useState(before);
  const [reason, setReason] = useState("");
  const [attempted, setAttempted] = useState(false);
  // Only the time that changed is sent: the other punch keeps its own seconds, photo and place.
  const inTime = times.in && times.in !== before.in ? times.in : undefined;
  const outTime = times.out && times.out !== before.out ? times.out : undefined;
  const timeError = attempted && !inTime && !outTime ? "Sửa giờ vào hoặc giờ ra" : "";
  const submit = () => {
    setAttempted(true);
    if ((!inTime && !outTime) || !reason.trim()) return;
    correct.mutate({ inTime, outTime, reason: reason.trim() }, { onSuccess: () => { toast.success("Đã sửa công"); onDone(); } });
  };
  const field = (key: "in" | "out", label: string) => (
    <ErgTextField error={Boolean(timeError)} label={label} onChange={(event) => setTimes((current) => ({ ...current, [key]: event.target.value }))} slotProps={{ inputLabel: { shrink: true } }} type="time" value={times[key]} />
  );
  return (
    <Section title="Sửa công">
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "1fr 1fr", mt: 0.5 }}>
        {field("in", "Giờ vào")}
        {field("out", "Giờ ra")}
      </Box>
      {timeError ? <Typography color="error" variant="caption">{timeError}</Typography> : null}
      <ErgTextField
        error={attempted && !reason.trim()}
        helperText={attempted && !reason.trim() ? "Nhập lý do sửa công" : "Giáo viên nhận được thông báo kèm lý do này."}
        label="Lý do"
        multiline
        onChange={(event) => setReason(event.target.value)}
        required
        rows={2}
        slotProps={{ htmlInput: { maxLength: 500 } }}
        sx={{ mt: 0.5 }}
        value={reason}
      />
      {correct.isError ? <Alert severity="error">{requestErrorText(correct.error)}</Alert> : null}
      <ErgButton loading={correct.isPending} onClick={submit} sx={{ justifySelf: "end" }} variant="outlined">Lưu sửa công</ErgButton>
    </Section>
  );
}

function Body({ onDone, record }: { onDone: () => void; record: DayRecord }) {
  const canEdit = useMyAccess().canButton("admin.timesheet", "edit");
  const meta = codeMeta(record.code, timingExcuse(record));
  const punches = record.punches ?? [];
  const attempts = record.attempts ?? [];
  const requests = record.requests ?? [];
  const changes = record.changes ?? [];
  const shift = record.shiftStart ? `Ca ${hhmm(record.shiftStart)} – ${hhmm(record.shiftEnd)}` : "Không có ca";
  const late = [record.lateMinutes ? `muộn ${record.lateMinutes} phút${record.lateApproved ? " (đã duyệt)" : ""}` : "", record.earlyMinutes ? `về sớm ${record.earlyMinutes} phút${record.earlyApproved ? " (đã duyệt)" : ""}` : ""].filter(Boolean).join(", ");
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <ErgStatusChip label={meta?.label ?? "Chưa có công"} tone={meta?.tone ?? "neutral"} />
        <Typography variant="body2">{[`${unitsVi(record.units ?? 0)} công`, shift, late].filter(Boolean).join(" · ")}</Typography>
      </Box>
      <Section title="Lượt chấm">
        {punches.length ? punches.map((punch) => (
          <Box key={punch.id}>
            <Typography variant="body2">
              {`${DIRECTION[punch.direction ?? "IN"]} ${formatTimeVi(punch.time)} · ${punch.method === "ADMIN" ? "Phòng đào tạo sửa" : punch.status ? PUNCH_STATUS[punch.status].label : ""}`}
            </Typography>
            {punch.note || punch.by ? <Typography color="text.secondary" variant="caption">{[punch.by, punch.note].filter(Boolean).join(": ")}</Typography> : null}
          </Box>
        )) : <Typography color="text.secondary" variant="body2">Không có lượt chấm nào.</Typography>}
      </Section>
      {attempts.length ? (
        <Section title="Lượt bấm chưa tới máy chủ">
          {attempts.map((attempt, i) => <Typography key={i} variant="body2">{`Bấm chấm ${attempt.direction === "OUT" ? "ra" : "vào"} lúc ${formatTimeVi(attempt.tappedAt)} · máy gửi lại ${formatDateTimeVi(attempt.receivedAt)}`}</Typography>)}
          <Typography color="text.secondary" variant="caption">Giờ bấm lấy từ điện thoại của giáo viên, chưa tính công. Đối chiếu rồi sửa công bên dưới nếu đúng.</Typography>
        </Section>
      ) : null}
      {requests.length ? (
        <Section title="Đơn đã duyệt">
          {requests.map((request) => <Typography key={request.id} variant="body2">{`${requestTitle(request)} · ${requestTimeText(request)} · ${request.code ?? ""}`}</Typography>)}
        </Section>
      ) : null}
      {changes.length ? (
        <Section title="Lịch sử sửa công">
          {changes.map((change, i) => {
            const detail = (change.detail ?? {}) as Record<string, unknown>;
            return (
              <Box key={i}>
                <Typography variant="body2">{`${formatDateTimeVi(change.at)} · ${change.by ?? ""}: ${String(detail.reason ?? "")}`}</Typography>
                <Typography color="text.secondary" variant="caption">{`Trước: ${snapshotText(detail.before)}. Sau: ${snapshotText(detail.after)}.`}</Typography>
              </Box>
            );
          })}
        </Section>
      ) : null}
      {!canEdit ? null : record.blockCode ? <Alert severity="info">{BLOCK_TEXT[record.blockCode] ?? "Không sửa được công ngày này."}</Alert> : <CorrectForm onDone={onDone} record={record} />}
    </Box>
  );
}

/** One person's day from the month sheet: what was recorded, who changed it, and «Sửa công» for a day the system got wrong. */
export function PersonDayDialog({ date, name, onClose, userId }: PersonDayDialogProps) {
  const { data, error, isError, refetch } = usePersonDay(userId, date);
  return (
    <ErgDialog actions={<ErgButton onClick={onClose} variant="text">Đóng</ErgButton>} maxWidth="sm" onClose={onClose} open title={`${name} · ${longDate(date)}`}>
      {isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description={requestErrorText(error)} title="Không tải được ngày công" />
      ) : !data ? <ErgSkeleton height={240} /> : <Body onDone={onClose} record={data} />}
    </ErgDialog>
  );
}
