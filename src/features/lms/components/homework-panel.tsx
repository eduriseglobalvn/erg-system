import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ErgDataTableShell } from "@/components/erg-mui/erg-table";
import { foldSearchText } from "@/domain/formatters/search-text";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { ClassroomSnapshot, AssignmentRun } from "@/domain/school/classroom-types";
import { serverNow } from "@/lib/server-clock";

interface HomeworkPanelProps {
  selectedClass?: ClassroomSnapshot;
  runs: AssignmentRun[];
  onAssign: () => void;
  onViewProgress: (runId: string) => void;
}

type RunStatus = "review" | "done" | "open";

const ALL = "all";
const STATUS_LABEL: Record<RunStatus, string> = { review: "Cần chấm", done: "Hoàn thành", open: "Đang diễn ra" };
const STATUS_TONE = { review: "warning", done: "success", open: "info" } as const;

export function getRunStatus(run: AssignmentRun): RunStatus {
  if (run.needsReviewCount > 0) return "review";
  return run.completionRate >= 100 ? "done" : "open";
}

/** Scheduled for later: students cannot start it yet (the server refuses before startAt). */
export const opensLater = (run: Pick<AssignmentRun, "startAt">, now = serverNow()) => {
  const at = run.startAt ? Date.parse(run.startAt) : Number.NaN;
  return !Number.isNaN(at) && at > now;
};

const completionLabel = (run: AssignmentRun) =>
  (run.recipientCount ?? 0) + run.submittedCount + run.inProgressCount > 0 ? `${Math.round(run.completionRate)}%` : "—";

export function HomeworkPanel({ selectedClass, runs, onAssign, onViewProgress }: HomeworkPanelProps) {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState(ALL);
  const [status, setStatus] = useState(ALL);

  const subjectOptions = useMemo(
    () => [
      { label: "Tất cả môn học", value: ALL },
      ...Array.from(new Set(runs.map((run) => run.subjectLabel).filter(Boolean))).map((s) => ({ label: s, value: s })),
    ],
    [runs],
  );
  const statusOptions = [
    { label: "Tất cả trạng thái", value: ALL },
    ...(Object.keys(STATUS_LABEL) as RunStatus[]).map((key) => ({ label: STATUS_LABEL[key], value: key })),
  ];

  const filtered = useMemo(() => {
    const needle = foldSearchText(query);
    return runs.filter(
      (run) =>
        (!needle || foldSearchText(run.title).includes(needle)) &&
        (subject === ALL || run.subjectLabel === subject) &&
        (status === ALL || getRunStatus(run) === status),
    );
  }, [runs, query, subject, status]);

  const hasFilter = Boolean(query.trim()) || subject !== ALL || status !== ALL;
  return (
    <>
      <ErgPageHeader
        description={selectedClass ? `Lớp ${selectedClass.className}` : undefined}
        primaryAction={
          <ErgButton leadingIcon={<AddIcon />} onClick={onAssign} variant="contained">
            Giao bài
          </ErgButton>
        }
        title="Danh sách hoạt động"
      />
      <Box
        sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 2fr) 1fr 1fr" }, mb: 2 }}
      >
        <ErgSearchField
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tìm theo tên bài"
          slotProps={{ htmlInput: { "aria-label": "Tìm theo tên bài" } }}
          value={query}
        />
        <ErgSelect
          label="Môn học"
          onChange={(event) => setSubject(event.target.value)}
          options={subjectOptions}
          size="small"
          value={subject}
        />
        <ErgSelect
          label="Trạng thái"
          onChange={(event) => setStatus(event.target.value)}
          options={statusOptions}
          size="small"
          value={status}
        />
      </Box>
      {filtered.length === 0 ? (
        <ErgEmptyState
          description={hasFilter ? "Thử đổi từ khóa hoặc bộ lọc." : "Giao bài đầu tiên để theo dõi tiến độ của học sinh."}
          icon={<AssignmentOutlinedIcon />}
          title={hasFilter ? "Không có hoạt động phù hợp" : "Chưa có hoạt động nào"}
        />
      ) : (
        <>
        {/* Phone: one row per activity instead of a squeezed table. */}
        <Box component="ul" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, display: { md: "none", xs: "block" }, listStyle: "none", m: 0, overflow: "hidden", p: 0 }}>
          {filtered.map((run) => {
            const runStatus = getRunStatus(run);
            const due = formatShortDateTimeVi(run.dueAt) || formatShortDateTimeVi(run.dueLabel) || run.dueLabel;
            const opens = opensLater(run) ? `Mở ${formatShortDateTimeVi(run.startAt)}` : "";
            return (
              <Box component="li" key={run.id} sx={{ "& + &": { borderTop: 1, borderColor: "divider" } }}>
                <ButtonBase
                  onClick={() => onViewProgress(run.id)}
                  sx={{ alignItems: "center", display: "flex", gap: 1.5, minHeight: 60, px: 2, py: 1.5, textAlign: "left", width: "100%" }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: "fontWeightMedium" }} variant="body2">
                      {run.title}
                    </Typography>
                    <Typography color="text.secondary" variant="caption">
                      {[run.targetLevel || selectedClass?.className || "Cả lớp", opens, due && !/^(Hạn|Chưa)/.test(due) ? `Hạn ${due}` : due].filter(Boolean).join(" · ")}
                    </Typography>
                    <Box sx={{ alignItems: "center", display: "flex", gap: 1, mt: 0.75 }}>
                      <ErgStatusChip label={STATUS_LABEL[runStatus]} tone={STATUS_TONE[runStatus]} />
                      <Typography color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }} variant="caption">
                        Hoàn thành {completionLabel(run)}
                      </Typography>
                    </Box>
                  </Box>
                  <ChevronRightIcon fontSize="small" sx={{ color: "text.secondary" }} />
                </ButtonBase>
              </Box>
            );
          })}
        </Box>
        <ErgDataTableShell sx={{ display: { md: "flex", xs: "none" } }}>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Tên bài</TableCell>
                  <TableCell>Môn học</TableCell>
                  <TableCell>Đối tượng</TableCell>
                  <TableCell>Giờ mở</TableCell>
                  <TableCell>Hạn nộp</TableCell>
                  <TableCell>Đã hoàn thành</TableCell>
                  <TableCell>Trạng thái</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((run) => {
                  const runStatus = getRunStatus(run);
                  return (
                    <TableRow hover key={run.id} onClick={() => onViewProgress(run.id)} sx={{ cursor: "pointer" }}>
                      <TableCell>
                        <Typography sx={{ fontWeight: "fontWeightMedium" }} variant="body2">
                          {run.title}
                        </Typography>
                      </TableCell>
                      <TableCell>{run.subjectLabel || "—"}</TableCell>
                      <TableCell>{run.targetLevel || selectedClass?.className || "Cả lớp"}</TableCell>
                      <TableCell sx={{ color: opensLater(run) ? "warning.main" : undefined, whiteSpace: "nowrap" }}>
                        {formatShortDateTimeVi(run.startAt) || "Ngay khi giao"}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatShortDateTimeVi(run.dueAt) || formatShortDateTimeVi(run.dueLabel) || run.dueLabel}</TableCell>
                      <TableCell>{completionLabel(run)}</TableCell>
                      <TableCell>
                        <ErgStatusChip label={STATUS_LABEL[runStatus]} tone={STATUS_TONE[runStatus]} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </ErgDataTableShell>
        </>
      )}
    </>
  );
}
