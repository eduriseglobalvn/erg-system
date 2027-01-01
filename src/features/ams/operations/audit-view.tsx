import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgDataTableShell, ErgMetricStrip, ErgStatusChip, ErgTable } from "@/components/erg-mui";
import { useAmsAuditRounds } from "@/features/ams/api/ams-query";
import type { AmsAuditRound } from "@/features/ams/api/ams-types";
import { AmsCard, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { PendingBackendButton } from "@/features/ams/operations/pending-backend-button";
import { dateOrDash, TruncatedName } from "@/features/ams/schools/schools-common";
import type { AmsTone } from "@/features/ams/utils/ams-format";

const STATUS: Record<AmsAuditRound["status"], { label: string; tone: AmsTone }> = {
  planned: { label: "Chưa bắt đầu", tone: "neutral" },
  in_progress: { label: "Đang kiểm", tone: "info" },
  done: { label: "Xong", tone: "success" },
};

const percent = (found: number, expected: number) => (expected > 0 ? Math.min(100, Math.round((found / expected) * 100)) : 0);
const total = (rounds: AmsAuditRound[], pick: (r: AmsAuditRound) => number) => rounds.reduce((n, r) => n + pick(r), 0);

export function AuditView() {
  const query = useAmsAuditRounds();
  const { canRunAudit } = useAmsAccess();
  return (
    <AmsPageFrame
      actions={canRunAudit ? <PendingBackendButton label="Đợt mới" /> : undefined}
      crumb="Vận hành / Kiểm kê"
      description="Nhân viên IT kiểm bằng điện thoại, mất mạng vẫn làm được, có mạng thì tự gửi lên"
      title="Kiểm kê"
    >
      <AmsQueryState empty={{ title: "Chưa có đợt kiểm kê nào" }} query={query}>
        {(rounds) => {
          const expected = total(rounds, (r) => r.expected);
          const found = total(rounds, (r) => r.found);
          return (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <ErgMetricStrip
                items={[
                  { label: "Phải kiểm", value: expected, hint: "Chốt danh sách lúc mở đợt" },
                  { label: "Đã kiểm", value: found, hint: `${percent(found, expected)}% · còn ${Math.max(0, expected - found)}` },
                  { label: "Thiếu", value: total(rounds, (r) => r.missing) },
                  { label: "Thừa", value: total(rounds, (r) => r.extra), hint: "Quét thấy nhưng không có trong sổ" },
                ]}
              />
              <AmsCard padded={false} subtitle="Mỗi đợt kiểm một trường" title="Tiến độ theo trường">
                <ErgDataTableShell>
                  <ErgTable>
                    <TableHead>
                      <TableRow>
                        <TableCell>Trường</TableCell>
                        <TableCell sx={{ minWidth: 200 }}>Tiến độ</TableCell>
                        <TableCell align="right">Có mặt</TableCell>
                        <TableCell align="right">Thiếu</TableCell>
                        <TableCell align="right">Thừa</TableCell>
                        <TableCell>Hạn</TableCell>
                        <TableCell>Trạng thái</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {rounds.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell sx={{ maxWidth: 260 }}>
                            <TruncatedName name={r.schoolName} variant="body2" />
                            <Typography color="text.secondary" sx={{ fontFamily: "monospace" }} variant="caption">{r.code}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">{r.found}/{r.expected} thiết bị đã quét ({percent(r.found, r.expected)}%)</Typography>
                            <LinearProgress aria-label={`Tiến độ ${r.schoolName}`} value={percent(r.found, r.expected)} variant="determinate" />
                          </TableCell>
                          <TableCell align="right">{r.found}</TableCell>
                          <TableCell align="right">{r.missing}</TableCell>
                          <TableCell align="right">{r.extra}</TableCell>
                          <TableCell>{dateOrDash(r.dueDate)}</TableCell>
                          <TableCell><ErgStatusChip label={STATUS[r.status].label} tone={STATUS[r.status].tone} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </ErgTable>
                </ErgDataTableShell>
              </AmsCard>
            </Box>
          );
        }}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
