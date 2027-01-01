import { useState } from "react";
import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgConfirmDialog, ErgDataTableShell, ErgMetricStrip, ErgStatusChip, ErgTable } from "@/components/erg-mui";
import { useAmsAuditRounds, useAmsFinishAuditRoundMutation } from "@/features/ams/api/ams-query";
import type { AmsAuditRound } from "@/features/ams/api/ams-types";
import { AmsCard, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { AuditMissingDialog } from "@/features/ams/operations/audit-missing-dialog";
import { AuditRoundDialog } from "@/features/ams/operations/audit-round-dialog";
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
  const finish = useAmsFinishAuditRoundMutation();
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState<AmsAuditRound | null>(null);
  const [gaps, setGaps] = useState<AmsAuditRound | null>(null);
  return (
    <AmsPageFrame
      actions={canRunAudit ? <ErgButton onClick={() => setCreating(true)} variant="contained">Đợt mới</ErgButton> : undefined}
      crumb="Vận hành / Kiểm kê"
      description="Nhân viên IT kiểm bằng điện thoại, mất mạng vẫn làm được, có mạng thì tự gửi lên"
      title="Kiểm kê"
    >
      {creating ? <AuditRoundDialog onClose={() => setCreating(false)} /> : null}
      {gaps ? <AuditMissingDialog onClose={() => setGaps(null)} round={gaps} /> : null}
      <ErgConfirmDialog
        confirmLabel="Kết thúc đợt"
        description={closing ? `Đã quét ${closing.found}/${closing.expected} thiết bị. Kết thúc rồi thì không quét thêm được; máy chưa quét sẽ tính là thiếu.` : undefined}
        loading={finish.isPending}
        onCancel={() => setClosing(null)}
        onConfirm={() => closing && finish.mutate(closing.id, { onSettled: () => setClosing(null) })}
        open={closing !== null}
        title={`Kết thúc kiểm kê ${closing?.schoolName ?? ""}?`}
      />
      <AmsQueryState empty={{ title: "Chưa có đợt kiểm kê nào", description: canRunAudit ? "Bấm Đợt mới để mở đợt kiểm kê cho một trường." : undefined }} query={query}>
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
                        <TableCell />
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
                          <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                            <ErgButton onClick={() => setGaps(r)} size="small" variant="text">{r.status === "done" ? "Máy thiếu" : "Máy chưa quét"}</ErgButton>
                            {canRunAudit && r.status !== "done" ? <ErgButton onClick={() => setClosing(r)} size="small" variant="outlined">Kết thúc</ErgButton> : null}
                          </TableCell>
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
