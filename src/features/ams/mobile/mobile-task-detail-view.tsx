import { useState } from "react";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgStatusChip, ErgTextField } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsIncident, useAmsTasks, useAmsUpdateIncidentMutation } from "@/features/ams/api/ams-query";
import { AmsKeyValue, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, useGo } from "@/features/ams/mobile/mobile-ui";
import { taskStatusLabel, taskStatusTone } from "@/features/ams/mobile/task-labels";
import { incidentStatusLabel } from "@/features/ams/utils/ams-format";

export function MobileTaskDetailView({ taskId }: { taskId: string }) {
  const go = useGo();
  const tasks = useAmsTasks();
  const task = tasks.data?.find((t) => t.id === taskId);
  const incident = useAmsIncident(task?.kind === "incident" ? task.refId : "").data;
  const update = useAmsUpdateIncidentMutation();
  // Cause / action are not part of the incident API yet: kept locally until the backend takes them.
  const { canResolveIncident } = useAmsAccess();
  const [cause, setCause] = useState("");
  const [action, setAction] = useState("");

  const patch = (status: "in_progress" | "resolved") => {
    if (!incident) return;
    update.mutate({ id: incident.id, patch: { status } }, { onSuccess: () => { if (status === "resolved") go("/ams/m/tasks"); } });
  };

  return (
    <AmsQueryState query={{ data: task, isLoading: tasks.isLoading, isError: tasks.isError, refetch: tasks.refetch as never }}>
      {(t) => (
        <>
          <MobileTopBar
            backTo="/ams/m/tasks"
            subtitle={incident ? incidentStatusLabel(incident.status) : t.schoolName}
            title={incident ? `Sự cố ${incident.code}` : "Chi tiết việc"}
          />
          <MobileCard>
            <ErgStatusChip label={taskStatusLabel(t.status)} tone={taskStatusTone(t.status)} />
            <Typography sx={{ mt: 1 }} variant="subtitle1">{t.title}</Typography>
            <AmsKeyValue label="Trường" value={t.schoolName} />
            <AmsKeyValue label="Hẹn" value={t.dueAt ? formatDateTimeVi(t.dueAt) : null} />
            {incident ? (
              <>
                <AmsKeyValue label="Người báo" value={incident.reporterName} />
                <ErgButton onClick={() => go(`/ams/m/a/${incident.assetId}`)} sx={{ minHeight: 44 }} variant="text">Mở máy {incident.assetCode}</ErgButton>
              </>
            ) : null}
          </MobileCard>
          {incident && canResolveIncident ? (
            <>
              <MobileCard title="Kết quả xử lý">
                <ErgTextField fullWidth label="Nguyên nhân" onChange={(e) => setCause(e.target.value)} sx={{ mb: 1.5 }} value={cause} />
                <ErgTextField fullWidth label="Đã làm gì" multiline onChange={(e) => setAction(e.target.value)} rows={2} value={action} />
              </MobileCard>
              <ErgButton fullWidth loading={update.isPending} onClick={() => patch("resolved")} sx={{ minHeight: 48, mb: 1 }} variant="contained">Hoàn tất, báo giáo viên</ErgButton>
              <ErgButton disabled={incident.status === "in_progress"} fullWidth onClick={() => patch("in_progress")} sx={{ minHeight: 48 }} variant="outlined">Nhận xử lý</ErgButton>
            </>
          ) : null}
        </>
      )}
    </AmsQueryState>
  );
}
