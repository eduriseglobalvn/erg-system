import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { attemptMinutes, loadAttemptLog, type AttemptLogEntry, type ScoreBoardCell } from "@/features/lms/api/lms-class-score-board-api";

import { sheetScore } from "./class-score-sheet-model";

export type AttemptLogTarget = { cell: ScoreBoardCell; columnTitle: string; studentId: string; studentName: string };

/** «Luyện tập» cell detail: every handed-in attempt, the counted (highest) and the latest marked (owner rule 02/12/2026). */
export function AttemptLogDialog({ onClose, target }: { onClose: () => void; target: AttemptLogTarget | null }) {
  const assignmentIds = target ? [...new Set(target.cell.list.map((a) => a.assignmentId))] : [];
  // The board has the scores already; the log adds how many questions each attempt got right.
  const log = useQuery({
    enabled: Boolean(target),
    queryKey: ["lms", "attempt-log", target?.studentId, ...assignmentIds],
    queryFn: async () => {
      const logs = await Promise.all(assignmentIds.map((id) => loadAttemptLog(id, target?.studentId ?? "")));
      return new Map<string, AttemptLogEntry>(logs.flatMap((l) => l.attempts.map((e) => [e.attemptId, e] as const)));
    },
    meta: { silent: true },
  });
  const correct = (attemptId: string) => {
    const entry = log.data?.get(attemptId);
    return entry?.correctCount === null || entry?.correctCount === undefined ? "–" : `${entry.correctCount}/${entry.totalQuestions ?? "–"}`;
  };

  return (
    <ErgDialog
      actions={<ErgButton onClick={onClose} variant="text">Đóng</ErgButton>}
      description={target ? `${target.studentName} — ${target.cell.list.length} lần làm` : undefined}
      onClose={onClose}
      open={Boolean(target)}
      title={target ? `${target.columnTitle} · Luyện tập` : ""}
    >
      {target ? (
        <Stack spacing={1.5}>
          {/* 390px phones: the five columns scroll inside the dialog instead of overflowing it */}
          <Box sx={{ overflowX: "auto" }}>
          <Table size="small" aria-label="Các lần làm">
            <TableHead>
              <TableRow>
                <TableCell>Lần</TableCell>
                <TableCell>Nộp lúc</TableCell>
                <TableCell>Làm trong</TableCell>
                <TableCell>Đúng</TableCell>
                <TableCell>Điểm</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {target.cell.list.map((attempt, index) => {
                const minutes = attemptMinutes(attempt);
                return (
                  <TableRow key={attempt.id}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{formatDateTimeVi(attempt.submittedAt)}</TableCell>
                    <TableCell>{minutes === null ? "–" : `${minutes} phút`}</TableCell>
                    <TableCell>{log.isError ? "–" : log.isPending ? "…" : correct(attempt.id)}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                        <span>{sheetScore(attempt)}</span>
                        {attempt.id === target.cell.best.id ? <ErgStatusChip label="Cao nhất · tính vào bảng điểm" size="small" tone="success" /> : null}
                        {attempt.id === target.cell.latest.id ? <ErgStatusChip label="Gần nhất" size="small" tone="info" /> : null}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </Box>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>Lần đang làm dở chưa nộp thì không tính điểm.</Typography>
        </Stack>
      ) : null}
    </ErgDialog>
  );
}
