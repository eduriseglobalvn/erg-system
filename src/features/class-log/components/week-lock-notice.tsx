import { useState } from "react";
import Box from "@mui/material/Box";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ClassLogApproval, ClassLogWeek } from "../api/class-log-api";
import { approvalWeekLabel, approvedText, latestApproval } from "../domain/class-log-approval";
import { useRequestReopen } from "../hooks/use-class-log-queries";

/** The teacher's side of a week Phòng đào tạo confirmed: why it is locked and «Xin sửa sổ», one line per school. */
export function WeekLockNotice({ week }: { week: ClassLogWeek }) {
  const [asking, setAsking] = useState<ClassLogApproval | null>(null);
  const [reason, setReason] = useState("");
  const request = useRequestReopen();
  // absent in a cached copy from before the field
  const shown = (week.approvals ?? []).filter((a) => a.locked || a.events.at(-1)?.action === "REOPENED");
  const lastDate = week.days.filter((d) => d.periods.length > 0).at(-1)?.date;
  const close = () => { setAsking(null); setReason(""); };
  return (
    <>
      {shown.map((a) => {
        const approved = latestApproval(a);
        const last = a.events.at(-1);
        return (
          <Box key={a.schoolId} role="status" sx={{ ...t.type.small, alignItems: "center", bgcolor: a.locked ? t.classLog.present.bg : t.classLog.late.bg, color: a.locked ? t.classLog.present.color : t.classLog.late.color, borderRadius: `${t.radius.card}px`, display: "flex", flexWrap: "wrap", gap: 1, px: 2, py: 1 }}>
            {a.locked ? <LockOutlinedIcon fontSize="small" /> : null}
            <Box sx={{ flex: "1 1 240px" }}>
              {a.locked && approved ? `${approvedText(approved, { schoolName: a.schoolName, week: approvalWeekLabel(week.weekStart, lastDate) })}. Sổ đã khoá.` : `Sổ tại trường ${a.schoolName} đã được mở lại. Sửa xong, Phòng đào tạo sẽ xác nhận lại.`}
              {last?.action === "REOPEN_DECLINED" ? <Box>{`Yêu cầu sửa bị từ chối${last.note ? `: ${last.note}` : "."}`}</Box> : null}
            </Box>
            {!a.locked ? null : a.reopenRequested ? <Box component="strong" sx={{ fontWeight: t.type.label.fontWeight }}>Đang chờ duyệt yêu cầu sửa</Box> : (
              <ErgButton onClick={() => setAsking(a)} size="small" variant="outlined">Xin sửa sổ</ErgButton>
            )}
          </Box>
        );
      })}
      <ErgConfirmDialog
        confirmDisabled={!reason.trim()}
        confirmLabel="Gửi yêu cầu"
        description="Phòng đào tạo mở lại sổ thì bạn mới sửa được. Mọi thay đổi sau đó đều được ghi nhật ký."
        loading={request.isPending}
        onCancel={close}
        onConfirm={() => asking && request.mutate({ weekStart: week.weekStart, schoolId: asking.schoolId, reason: reason.trim() }, { onSuccess: close })}
        open={asking !== null}
        title={`Xin sửa sổ đầu bài · ${asking?.schoolName ?? ""}`}
      >
        <ErgTextField label="Lý do" multiline minRows={2} onChange={(e) => setReason(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} sx={{ mt: 2 }} value={reason} />
      </ErgConfirmDialog>
    </>
  );
}
