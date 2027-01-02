import { useState, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { formatDateViHcm, todayInput } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { TeachingMonthSheet } from "../../api/timekeeping-teaching-api";
import { useCloseTeachingMonth, useReopenTeachingMonth } from "../api/teaching-hours-query";
import { closeStatusText } from "../domain/teaching-copy";
import { monthEnded, teachingErrorText } from "../domain/teaching-model";

/** The three figures and the progress bar on top of the month sheet (CongThang boards): bar = teachers who confirmed, green once everyone did. */
export function MonthStatusStrip({ data, leading, month }: { data: TeachingMonthSheet; leading?: ReactNode; month: string }) {
  const confirmed = data.confirmedCount ?? 0;
  const teachers = data.teacherCount ?? 0;
  const total = (data.rows ?? []).reduce((sum, row) => sum + (row.total ?? 0), 0);
  const percent = teachers ? Math.round((confirmed * 100) / teachers) : 0;
  const stats = [["Giáo viên", String(teachers)], ["Tổng số tiết", String(total)], ["GV đã xác nhận", `${confirmed}/${teachers}`]] as const;
  return (
    <Box sx={{ alignItems: "center", bgcolor: t.color.surfaceMuted, borderBottom: `1px solid ${t.color.divider}`, display: "flex", flexWrap: "wrap", gap: 3, px: 3, py: "14px" }}>
      {leading}
      {stats.map(([label, value]) => (
        <Box key={label} sx={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <Box component="span" sx={{ ...t.type.note, color: "text.secondary" }}>{label}</Box>
          <Box component="strong" sx={{ fontSize: "1.25rem", fontVariantNumeric: "tabular-nums", fontWeight: t.type.label.fontWeight }}>{value}</Box>
        </Box>
      ))}
      <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 0.75, maxWidth: 320, minWidth: 200, ml: "auto" }}>
        <Box component="span" sx={{ ...t.type.note, color: t.color.textSecondary }}>{closeStatusText(data.status, monthEnded(month, todayInput()), confirmed, teachers, data.closedAt)}</Box>
        <Box component="span" sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, display: "block", height: 6, overflow: "hidden" }}>
          <Box component="span" sx={{ bgcolor: teachers > 0 && confirmed === teachers ? t.color.success : t.color.primary, borderRadius: `${t.radius.chip}px`, display: "block", height: "100%", width: `${percent}%` }} />
        </Box>
      </Box>
    </Box>
  );
}

/** «Chốt tháng N», the contained button of the month sheets; only `timekeeping.manage` sees it. Greyed (not hidden) until every teacher confirmed; a closed month offers «Mở lại tháng» instead. */
export function MonthCloseButton({ canClose, data, month }: { canClose: boolean; data: TeachingMonthSheet; month: string }) {
  const close = useCloseTeachingMonth(month);
  const [confirming, setConfirming] = useState(false);
  // The server refuses once while taught periods have no report; the dialog then names them and asks again.
  const [missing, setMissing] = useState("");
  if (!canClose) return null;
  if (data.status === "CLOSED") return <ReopenMonthButton data={data} month={month} />;
  const teachers = data.teacherCount ?? 0;
  const ready = data.status === "READY";
  const dismiss = () => { setConfirming(false); setMissing(""); };
  const run = () => close.mutate(missing !== "", {
    onError: (error) => {
      if ((error as { code?: unknown }).code === "MISSING_REPORTS") return setMissing(error.message);
      dismiss();
      toast.error(teachingErrorText(error));
    },
    onSuccess: () => { dismiss(); toast.success(`Đã chốt tháng ${month.slice(5)}`); },
  });
  const hint = ready ? "Khoá số tiết và gửi sang tính lương" : `Cần đủ ${teachers} GV xác nhận mới chốt được`;

  return (
    <>
      <Tooltip title={hint}>
        <Box component="span">
          <ErgButton
            disabled={!ready}
            onClick={() => setConfirming(true)}
            sx={{ "&.Mui-disabled": { bgcolor: t.color.divider, color: t.color.textMuted }, px: "18px" }}
            variant="contained"
          >
            {`Chốt tháng ${month.slice(5)}`}
          </ErgButton>
        </Box>
      </Tooltip>
      <ErgConfirmDialog
        confirmLabel={missing ? "Vẫn chốt" : `Chốt tháng ${month.slice(5)}`}
        destructive={missing !== ""}
        description="Khoá số tiết của cả hai bảng (giáo viên và trợ giảng) và gửi sang tính lương. Sau khi chốt, sửa lịch không đổi được số tiết."
        loading={close.isPending}
        onCancel={dismiss}
        onConfirm={run}
        open={confirming}
        title={`Chốt tháng ${month.slice(5)}/${month.slice(0, 4)}?`}
      >
        {missing ? <Alert severity="warning" sx={{ mt: 2 }}>{missing}</Alert> : null}
      </ErgConfirmDialog>
    </>
  );
}

/** «Mở lại tháng» of a closed month: the reason goes into the log, teachers can report again and HR closes the month once more. */
function ReopenMonthButton({ data, month }: { data: TeachingMonthSheet; month: string }) {
  const reopen = useReopenTeachingMonth(month);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const close = () => { setOpen(false); setReason(""); };
  return (
    <>
      <Tooltip title={`Đã chốt ${formatDateViHcm(data.closedAt)}`}>
        <Box component="span"><ErgButton onClick={() => setOpen(true)} sx={{ px: "18px" }} variant="outlined">{`Mở lại tháng ${month.slice(5)}`}</ErgButton></Box>
      </Tooltip>
      <ErgConfirmDialog
        confirmDisabled={!reason.trim()}
        confirmLabel="Mở lại tháng"
        description="Số tiết được tính lại từ lịch dạy và giáo viên ghi bù sổ đầu bài được. Sửa xong phải chốt lại. Lý do được ghi vào nhật ký."
        loading={reopen.isPending}
        onCancel={close}
        onConfirm={() => reopen.mutate(reason.trim(), {
          onError: (error) => toast.error(teachingErrorText(error)),
          onSuccess: () => { close(); toast.success(`Đã mở lại tháng ${month.slice(5)}`); },
        })}
        open={open}
        title={`Mở lại tháng ${month.slice(5)}/${month.slice(0, 4)}?`}
      >
        <ErgTextField fullWidth label="Lý do" multiline onChange={(event) => setReason(event.target.value)} required rows={2} sx={{ mt: 2 }} value={reason} />
      </ErgConfirmDialog>
    </>
  );
}
