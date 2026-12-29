import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ErgDataTableShell } from "@/components/erg-mui/erg-table";
import { ErgTabCount } from "@/components/erg-mui/erg-tabs";
import { foldSearchText } from "@/domain/formatters/search-text";
import { lmsAssignmentReadQueryKeys, useUpdateLmsAssignmentMutation } from "@/features/lms/api/lms-assignment-command-query";
import { loadLmsAssignmentProgressWorkspace } from "@/features/lms/api/lms-assignment-progress-api";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { ClassroomSnapshot, AssignmentRun } from "@/domain/school/classroom-types";
import { hasApiBase } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { serverNow, useServerNow } from "@/lib/server-clock";

interface HomeworkPanelProps {
  selectedClass?: ClassroomSnapshot;
  runs: AssignmentRun[];
  onAssign: () => void;
  onViewProgress: (runId: string) => void;
}

type RunStatus = "review" | "open" | "expired" | "done";

const ALL = "all";
const STATUS_LABEL: Record<RunStatus, string> = { review: "Cần chấm", open: "Đang diễn ra", expired: "Hết hạn", done: "Hoàn thành" };
const STATUS_TONE = { review: "warning", open: "info", expired: "neutral", done: "success" } as const;

const dueTime = (run: AssignmentRun) => (run.dueAt ? Date.parse(run.dueAt) : Number.NaN);

export function getRunStatus(run: AssignmentRun, now = serverNow()): RunStatus {
  if (run.needsReviewCount > 0) return "review";
  if (run.completionRate >= 100) return "done";
  return dueTime(run) <= now ? "expired" : "open";
}

const hasEnded = (run: AssignmentRun) => ["expired", "done"].includes(getRunStatus(run));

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
  const [endingRun, setEndingRun] = useState<AssignmentRun | null>(null);
  // Moves a run to the ended list when its deadline passes on an open page.
  useServerNow();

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

  const needle = foldSearchText(query);
  const filtered = runs.filter(
    (run) =>
      (!needle || foldSearchText(run.title).includes(needle)) &&
      (subject === ALL || run.subjectLabel === subject) &&
      (status === ALL || getRunStatus(run) === status),
  );
  const openRuns = filtered.filter((run) => !hasEnded(run));
  const endedRuns = filtered.filter(hasEnded).sort((left, right) => (dueTime(right) || 0) - (dueTime(left) || 0));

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
        title="Bài đã giao"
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
          {!hasFilter || openRuns.length > 0 ? (
            <RunSection
              emptyText="Không còn bài nào đang diễn ra."
              fallbackTarget={selectedClass?.className}
              hint="Còn hạn nộp"
              onEnd={setEndingRun}
              onViewProgress={onViewProgress}
              runs={openRuns}
              title="Đang diễn ra"
            />
          ) : null}
          {!hasFilter || endedRuns.length > 0 ? (
            <RunSection
              emptyText="Chưa có bài nào kết thúc."
              fallbackTarget={selectedClass?.className}
              hint="Hết hạn nộp hoặc cả lớp đã làm xong"
              onViewProgress={onViewProgress}
              runs={endedRuns}
              title="Đã kết thúc"
            />
          ) : null}
        </>
      )}
      {endingRun ? <EndRunDialog onClose={() => setEndingRun(null)} run={endingRun} /> : null}
    </>
  );
}

/** Ending a run: the server moves its deadline to now, refuses new attempts and collects the running ones. */
function EndRunDialog({ onClose, run }: { onClose: () => void; run: AssignmentRun }) {
  const mutation = useUpdateLmsAssignmentMutation();
  // The list has no such count. Without it (loading, failed) the description still says what happens to them.
  const { data: working = 0 } = useQuery({
    queryKey: [...lmsAssignmentReadQueryKeys.assignmentProgress(run.id, getDefaultTenantId()), "in-progress"],
    queryFn: async ({ signal }) => (await loadLmsAssignmentProgressWorkspace({ assignmentId: run.id, page: 0, size: 1 }, signal)).summary.inProgressCount ?? 0,
    enabled: hasApiBase(),
    staleTime: 0,
  });
  return (
    <ErgConfirmDialog
      confirmLabel="Kết thúc"
      description="Hạn nộp chuyển về lúc này. Em đang làm dở bị thu bài và chấm theo các câu đã làm; em chưa làm thì không có điểm. Điểm đã có giữ nguyên. Muốn mở lại thì bấm vào bài rồi chọn «Đổi thời gian»."
      destructive
      impact={working > 0 ? `${working} em đang làm dở sẽ bị thu bài ngay.` : undefined}
      loading={mutation.isPending}
      onCancel={onClose}
      onConfirm={() =>
        // A failure shows the app-wide error toast and leaves the dialog open to retry.
        // dueAt is for a backend that does not know endNow yet: it ignores the flag, and the run would stay open.
        mutation.mutate(
          { assignmentId: run.id, dueAt: new Date(serverNow()).toISOString(), endNow: true },
          {
            onSuccess: () => {
              toast.success("Đã kết thúc bài.");
              onClose();
            },
          },
        )
      }
      open
      title={`Kết thúc «${run.title}»?`}
    />
  );
}

type RunSectionProps = {
  emptyText: string;
  fallbackTarget?: string;
  hint: string;
  onEnd?: (run: AssignmentRun) => void;
  onViewProgress: (runId: string) => void;
  runs: AssignmentRun[];
  title: string;
};

function RunSection({ emptyText, fallbackTarget, hint, onEnd, onViewProgress, runs, title }: RunSectionProps) {
  const endButton = (run: AssignmentRun) =>
    onEnd && getRunStatus(run) === "open" && !opensLater(run) ? (
      <ErgButton
        aria-label={`Kết thúc ${run.title}`}
        color="error"
        onClick={(event) => {
          event.stopPropagation();
          onEnd(run);
        }}
        size="small"
        sx={{ flexShrink: 0, mr: { xs: 1.5, md: 0 } }}
        variant="outlined"
      >
        Kết thúc
      </ErgButton>
    ) : null;

  return (
    <Box aria-label={title} component="section" sx={{ mb: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
        <Typography component="h2" variant="h6">{title}</Typography>
        <ErgTabCount count={runs.length} />
        <Typography color="text.secondary" variant="body2">{hint}</Typography>
      </Box>
      {runs.length === 0 ? (
        <Typography
          color="text.secondary"
          sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, p: 2 }}
          variant="body2"
        >
          {emptyText}
        </Typography>
      ) : (
        <>
        {/* Phone: one row per activity instead of a squeezed table. */}
        <Box component="ul" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, display: { md: "none", xs: "block" }, listStyle: "none", m: 0, overflow: "hidden", p: 0 }}>
          {runs.map((run) => {
            const runStatus = getRunStatus(run);
            const due = formatShortDateTimeVi(run.dueAt) || formatShortDateTimeVi(run.dueLabel) || run.dueLabel;
            const opens = opensLater(run) ? `Mở ${formatShortDateTimeVi(run.startAt)}` : "";
            return (
              <Box component="li" key={run.id} sx={{ alignItems: "center", display: "flex", "& + &": { borderTop: 1, borderColor: "divider" } }}>
                <ButtonBase
                  onClick={() => onViewProgress(run.id)}
                  sx={{ alignItems: "center", display: "flex", gap: 1.5, flex: 1, minHeight: 60, minWidth: 0, px: 2, py: 1.5, textAlign: "left" }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: "fontWeightMedium" }} variant="body2">
                      {run.title}
                    </Typography>
                    <Typography color="text.secondary" variant="caption">
                      {[run.targetLevel || fallbackTarget || "Cả lớp", opens, due && !/^(Hạn|Chưa)/.test(due) ? `Hạn ${due}` : due].filter(Boolean).join(" · ")}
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
                {endButton(run)}
              </Box>
            );
          })}
        </Box>
        <ErgDataTableShell sx={{ display: { md: "flex", xs: "none" } }}>
          <Box sx={{ overflowX: "auto" }}>
            {/* Fixed widths keep the columns of the two lists in line. */}
            <Table size="small" sx={{ minWidth: 1000, tableLayout: "fixed", "& th, & td:not(:first-of-type)": { whiteSpace: "nowrap" } }}>
              <TableHead>
                <TableRow>
                  <TableCell>Tên bài</TableCell>
                  <TableCell sx={{ width: 120 }}>Môn học</TableCell>
                  <TableCell sx={{ width: 100 }}>Đối tượng</TableCell>
                  <TableCell sx={{ width: 124 }}>Giờ mở</TableCell>
                  <TableCell sx={{ width: 136 }}>Hạn nộp</TableCell>
                  <TableCell sx={{ width: 128 }}>Đã hoàn thành</TableCell>
                  <TableCell sx={{ width: 136 }}>Trạng thái</TableCell>
                  <TableCell sx={{ width: 112 }}>{onEnd ? "Thao tác" : null}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {runs.map((run) => {
                  const runStatus = getRunStatus(run);
                  return (
                    <TableRow hover key={run.id} onClick={() => onViewProgress(run.id)} sx={{ cursor: "pointer" }}>
                      <TableCell>
                        <Typography sx={{ fontWeight: "fontWeightMedium" }} variant="body2">
                          {run.title}
                        </Typography>
                      </TableCell>
                      <TableCell>{run.subjectLabel || "—"}</TableCell>
                      <TableCell>{run.targetLevel || fallbackTarget || "Cả lớp"}</TableCell>
                      <TableCell sx={{ color: opensLater(run) ? "warning.main" : undefined, whiteSpace: "nowrap" }}>
                        {formatShortDateTimeVi(run.startAt) || "Ngay khi giao"}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatShortDateTimeVi(run.dueAt) || formatShortDateTimeVi(run.dueLabel) || run.dueLabel}</TableCell>
                      <TableCell>{completionLabel(run)}</TableCell>
                      <TableCell>
                        <ErgStatusChip label={STATUS_LABEL[runStatus]} tone={STATUS_TONE[runStatus]} />
                      </TableCell>
                      <TableCell sx={{ py: 0 }}>{endButton(run)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </ErgDataTableShell>
        </>
      )}
    </Box>
  );
}
