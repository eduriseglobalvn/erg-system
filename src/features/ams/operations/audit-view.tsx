import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui";
import { useAmsAuditRounds } from "@/features/ams/api/ams-query";
import type { AmsAuditRound } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { dateOrDash } from "@/features/ams/schools/schools-common";
import type { AmsTone } from "@/features/ams/utils/ams-format";

const STATUS: Record<AmsAuditRound["status"], { label: string; tone: AmsTone }> = {
  planned: { label: "Đã lên lịch", tone: "neutral" },
  in_progress: { label: "Đang kiểm kê", tone: "info" },
  done: { label: "Hoàn tất", tone: "success" },
};

const pct = (round: AmsAuditRound) => (round.expected > 0 ? Math.min(100, Math.round((round.found / round.expected) * 100)) : 0);

export function AuditView() {
  const query = useAmsAuditRounds();
  return (
    <AmsPageFrame crumb="Vận hành" description="So sánh thiết bị trên sổ với thiết bị quét được tại trường" title="Kiểm kê">
      <AmsQueryState empty={{ title: "Chưa có đợt kiểm kê nào" }} query={query}>
        {(rounds) => (
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
            {rounds.map((r) => (
              <AmsCard action={<ErgStatusChip label={STATUS[r.status].label} tone={STATUS[r.status].tone} />} key={r.id} subtitle={`${r.code} · hạn ${dateOrDash(r.dueDate)}`} title={<span title={r.schoolName}>{r.schoolName}</span>}>
                <Typography variant="body2">{r.found}/{r.expected} thiết bị đã quét ({pct(r)}%)</Typography>
                <LinearProgress aria-label={`Tiến độ ${r.schoolName}`} sx={{ my: 1.5 }} value={pct(r)} variant="determinate" />
                <AmsKeyValue label="Thiếu" value={r.missing} />
                <AmsKeyValue label="Thừa" value={r.extra} />
              </AmsCard>
            ))}
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
