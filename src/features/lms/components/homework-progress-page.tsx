import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QUERY_POLICIES } from "@/lib/query-policy";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import {
  loadLmsAssignmentProgressRoster,
  type LmsAssignmentProgressWorkspace,
} from "@/features/lms/api/lms-assignment-progress-api";
import { lmsAssignmentReadQueryKeys, lmsReadPersistMeta } from "@/features/lms/api/lms-assignment-command-query";
import {
  useAssignmentReportQuery,
  useQuizQuestionAnalyticsQuery,
  type AssignmentReport,
  type AssignmentReportStudentRow,
  type QuizQuestionAnalyticsReport,
} from "@/features/quiz-reports";
import type { AssignmentRun, ClassroomSnapshot, ClassroomStudent } from "@/domain/school/classroom-types";
import { hasApiBase } from "@/lib/api-client";
import type { RealtimeStatus } from "@/lib/realtime/realtime-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { reviewAttemptsByStudent } from "@/features/lms/api/lms-manual-grading-api";
import { AssignmentTimingDialog } from "@/features/lms/components/assignment-timing-dialog";
import { AssignmentProgressMobile } from "@/features/lms/components/assignment-progress-mobile";
import {
  livePresence,
  useAssignmentLiveProgress,
  type LivePresence,
  type LiveProgressRow,
  type LiveRows,
} from "@/features/lms/components/assignment-progress-live";
import { ManualGradingDialog } from "@/features/lms/components/manual-grading-dialog";
import { QuestionMarksMatrix, QuestionMarksStrip } from "@/features/lms/components/assignment-progress-marks";
import { scoreLabel } from "@/features/lms/components/assignment-progress-mobile/progress-student-row";
import { useLmsMobileBreakpoint } from "@/features/lms/mobile/hooks/use-lms-mobile-breakpoint";
import { AssignmentProgressExportControl } from "@/features/reporting/components/assignment-progress-export-control";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

type ProgressStatus = "completed" | "inprogress" | "notstarted";

type StudentProgressRow = {
  id: string;
  name: string;
  /** Account id for notifications; absent when the source has none. */
  userId?: string;
  className: string;
  progress: number;
  score: number | null;
  scoreMax?: number;
  status: ProgressStatus;
  timestamp: string;
  /** Live only, while the attempt runs: working / tab idle or hidden / player closed. */
  presence?: LivePresence;
  /** Live only: "Câu 3/10 · 2 đúng · 1 sai". */
  detail?: string;
  /** Live only: per-question codes in quiz order (assignment-progress-marks). */
  marks?: string;
  /** Live only: 0-based question the player shows while connected. */
  current?: number;
};

type ProgressView = "students" | "questions";

const allStatusValue = "all";

const progressStatusCopy: Record<ProgressStatus, string> = {
  completed: "Đã nộp",
  inprogress: "Đang làm",
  notstarted: "Chưa mở",
};

const presenceCopy: Record<LivePresence, { label: string; tone: "warning" | "neutral" | "error" }> = {
  active: { label: "Đang làm", tone: "warning" },
  idle: { label: "Đang treo", tone: "neutral" },
  left: { label: "Đã thoát", tone: "error" },
};

export function HomeworkProgressPage({
  selectedClass,
  students,
  runs,
  initialRunId,
  onBack,
}: {
  selectedClass?: ClassroomSnapshot;
  students: ClassroomStudent[];
  runs: AssignmentRun[];
  initialRunId?: string | null;
  onBack: () => void;
}) {
  const [selectedRunId, setSelectedRunId] = useState(initialRunId || runs[0]?.id || "");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProgressStatus | typeof allStatusValue>(allStatusValue);
  const apiBacked = hasApiBase();
  const isMobile = useLmsMobileBreakpoint("(max-width: 767px)");
  const tenantId = getDefaultTenantId();

  useEffect(() => {
    const nextRunId = initialRunId && runs.some((run) => run.id === initialRunId) ? initialRunId : runs[0]?.id || "";
    if (!nextRunId) return;
    setSelectedRunId((current) => (runs.some((run) => run.id === current) ? current : nextRunId));
  }, [initialRunId, runs]);

  const progressQuery = useQuery({
    queryKey: lmsAssignmentReadQueryKeys.assignmentProgress(selectedRunId, tenantId),
    queryFn: ({ signal }) => loadLmsAssignmentProgressRoster({ assignmentId: selectedRunId }, signal),
    enabled: apiBacked && Boolean(selectedRunId),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.offlineCore.gcTime,
    meta: lmsReadPersistMeta(tenantId),
    refetchOnWindowFocus: false,
  });
  const assignmentReportQuery = useAssignmentReportQuery(apiBacked ? selectedRunId : "");
  // Live frames go on top of the snapshot above; "Làm mới" stays for scores (graded server-side, cached 30 s).
  const live = useAssignmentLiveProgress(apiBacked && selectedRunId ? selectedRunId : null);

  const selectedRun = runs.find((run) => run.id === selectedRunId) ?? runs[0];
  const selectedQuizVersionId = resolveSelectedQuizVersionId(selectedRun, progressQuery.data);
  const questionAnalyticsQuery = useQuizQuestionAnalyticsQuery(apiBacked ? selectedQuizVersionId : "");
  const questionAnalyticsSummary = useMemo(
    () => summarizeQuestionAnalytics(questionAnalyticsQuery.data),
    [questionAnalyticsQuery.data],
  );
  const fallbackRows = useMemo(
    () =>
      students.map((student, index): StudentProgressRow => {
        const statusType = (index * 3 + 2) % 3;
        const progress = statusType === 0 ? 100 : statusType === 1 ? Math.min(95, 10 + (index * 7) % 85) : 0;
        const status = statusType === 0 ? "completed" : statusType === 1 ? "inprogress" : "notstarted";

        return {
          id: student.id,
          name: student.name,
          className: student.className,
          progress,
          score: status === "completed" ? Math.min(100, 60 + (index * 4) % 40) : null,
          status,
          timestamp: status === "completed" ? `${(index % 5) + 1} giờ trước` : status === "inprogress" ? "10 phút trước" : "-",
        };
      }),
    [students],
  );
  const graphQlRows = useMemo(
    () => (progressQuery.data ? mapAssignmentProgressRows(progressQuery.data, selectedClass) : []),
    [progressQuery.data, selectedClass],
  );
  const reportRows = useMemo(
    () => (assignmentReportQuery.data ? mapAssignmentReportRows(assignmentReportQuery.data, selectedClass) : []),
    [assignmentReportQuery.data, selectedClass],
  );
  // The roster (every recipient, every page) first: the report can be a partial list.
  const snapshotRows = graphQlRows.length ? graphQlRows : reportRows;
  const progressRows = useMemo(
    () => (apiBacked ? snapshotRows.map((row) => withLiveProgress(row, live.rows, live.now)) : fallbackRows),
    [apiBacked, snapshotRows, live.rows, live.now, fallbackRows],
  );
  // Essay answers wait for the teacher: the row of such a hand-in opens the grading dialog (BUG-D-004).
  const reviewAttempts = useMemo(() => reviewAttemptsByStudent(progressQuery.data), [progressQuery.data]);
  const reviewAttemptOf = (row: StudentProgressRow) => reviewAttempts.get(row.id) ?? (row.userId ? reviewAttempts.get(row.userId) : undefined);
  const [grading, setGrading] = useState<{ attemptId: string; studentName: string } | null>(null);
  const [editingTiming, setEditingTiming] = useState(false);
  const [view, setView] = useState<ProgressView>("students");
  const hasMarks = progressRows.some((row) => row.marks);
  const filteredRows = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return progressRows.filter((row) => {
      const matchesSearch =
        !normalizedSearch ||
        row.name.toLowerCase().includes(normalizedSearch) ||
        row.className.toLowerCase().includes(normalizedSearch);

      return matchesSearch && (statusFilter === allStatusValue || row.status === statusFilter);
    });
  }, [progressRows, searchTerm, statusFilter]);
  const { total, completed, inProgress, notStarted } = progressCounts(
    progressRows,
    progressQuery.data,
    assignmentReportQuery.data,
    graphQlRows.length > 0,
  );
  const completedPct = total ? Math.round((completed / total) * 100) : 0;
  // Hand-ins reach this page up to 30 s (BE cache) + 15 s (staleTime) late: let the teacher see the age and reload.
  const updatedAt = Math.max(progressQuery.dataUpdatedAt, assignmentReportQuery.dataUpdatedAt);
  const updatedLabel = updatedAt ? `Cập nhật lúc ${formatDateTimeVi(updatedAt)}` : "";
  const refreshing = progressQuery.isFetching || assignmentReportQuery.isFetching;
  const refresh = apiBacked && selectedRunId
    ? () => { void progressQuery.refetch(); void assignmentReportQuery.refetch(); }
    : undefined;
  const needsReviewCount = assignmentReportQuery.data?.needsReviewCount ?? progressQuery.data?.summary.needsReviewCount ?? selectedRun?.needsReviewCount ?? 0;
  const liveBadge = live.status && !live.rejected ? <LiveBadge status={live.status} /> : null;

  if (isMobile) {
    const loading = apiBacked && (progressQuery.isLoading || assignmentReportQuery.isLoading) && !progressRows.length;
    const failed = apiBacked && progressQuery.isError && assignmentReportQuery.isError && !progressRows.length;
    return (
      <>
      {grading ? (
        <ManualGradingDialog attemptId={grading.attemptId} key={grading.attemptId} onClose={() => setGrading(null)} onGraded={() => refresh?.()} studentName={grading.studentName} />
      ) : null}
      <AssignmentProgressMobile
        classLabel={selectedClass?.className}
        counts={{ completed, inProgress, needsReview: needsReviewCount, notStarted, total }}
        gradeAction={(row) => {
          const attemptId = reviewAttempts.get(row.id) ?? (row.userId ? reviewAttempts.get(row.userId) : undefined);
          return attemptId ? () => setGrading({ attemptId, studentName: row.name }) : undefined;
        }}
        liveBadge={liveBadge}
        onBack={onBack}
        onRefresh={refresh}
        onSelectRun={setSelectedRunId}
        refreshing={refreshing}
        rows={progressRows}
        run={selectedRun}
        runs={runs}
        status={failed ? "error" : loading ? "loading" : "ready"}
        updatedLabel={updatedLabel}
      />
      </>
    );
  }

  const exportDisabledReason = !selectedRunId
    ? "Chọn một bài đã giao để xuất danh sách nộp bài."
    : !apiBacked
      ? "Cần kết nối máy chủ để xuất CSV."
      : "";

  const runMeta = [
    selectedRun?.dueLabel,
    questionAnalyticsSummary ? `${questionAnalyticsSummary.questionCount} câu · đúng TB ${questionAnalyticsSummary.averageCorrectRate}%` : "",
  ].filter(Boolean).join(" · ");

  return (
    // The page title comes from TeacherPageFrame (route); this strip keeps the numbers and actions.
    <Box sx={{ display: "flex", minHeight: "100%", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
      {grading ? (
        <ManualGradingDialog
          attemptId={grading.attemptId}
          key={grading.attemptId}
          onClose={() => setGrading(null)}
          onGraded={() => refresh?.()}
          studentName={grading.studentName}
        />
      ) : null}
      <Paper component="section" variant="outlined" sx={{ ...panelSx, flexShrink: 0, px: 2, py: 1, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box component="dl" sx={{ m: 0, display: "flex", flexWrap: "wrap", alignItems: "center", gap: { xs: 2, sm: 3 } }}>
            <ProgressStat label="Sĩ số" value={String(total)} />
            <ProgressStat label="Đã nộp" value={`${completed}/${total}`} hint={total ? `${completedPct}%` : undefined} />
            <ProgressStat label="Đang làm" value={String(inProgress)} />
            <ProgressStat label="Chưa mở" value={String(notStarted)} />
          </Box>
          <LinearProgress
            variant="determinate"
            value={completedPct}
            color="success"
            aria-label={`Đã nộp ${completedPct}%`}
            sx={{ mt: 0.75, height: 6, maxWidth: 480, borderRadius: 0.75, bgcolor: "action.hover" }}
          />
        </Box>
        <Box sx={{ display: "flex", flexShrink: 0, flexWrap: "wrap", alignItems: "center", gap: 1 }}>
          {liveBadge}
          {editingTiming && selectedRunId ? (
            <AssignmentTimingDialog assignmentId={selectedRunId} dueAt={progressQuery.data?.assignment.dueAt} onClose={() => setEditingTiming(false)} />
          ) : null}
          {apiBacked && selectedRunId ? (
            <Button variant="outlined" size="small" startIcon={<ScheduleOutlinedIcon />} onClick={() => setEditingTiming(true)}>
              Đổi thời gian
            </Button>
          ) : null}
          {updatedLabel ? <Typography variant="caption" sx={{ color: "text.secondary" }}>{updatedLabel}</Typography> : null}
          {refresh ? (
            <ErgButton variant="outlined" size="small" loading={refreshing} startIcon={<RefreshIcon />} onClick={refresh}>
              Làm mới
            </ErgButton>
          ) : null}
          <Tooltip title={exportDisabledReason} disableHoverListener={!exportDisabledReason}>
            <span>
              <AssignmentProgressExportControl assignmentId={selectedRunId} classId={selectedClass?.id} />
            </span>
          </Tooltip>
          <Button variant="text" size="small" onClick={onBack}>
            Về trang bài tập
          </Button>
        </Box>
      </Paper>

      <Box component="section" sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { lg: "260px minmax(0, 1fr)" }, minHeight: { lg: 0 }, flex: { lg: 1 }, overflow: { lg: "hidden" } }}>
        <Paper component="aside" variant="outlined" sx={{ ...panelSx, display: "flex", minHeight: 0, flexDirection: "column", p: 1.5 }}>
          <Typography variant="subtitle2" component="h2" sx={{ mb: 1, color: "text.secondary" }}>Bài đã giao</Typography>
          <Stack spacing={0.5} sx={{ minHeight: 0, flex: 1, overflowY: "auto", maxHeight: { xs: 224, lg: "none" } }}>
            {runs.length === 0 ? (
              <Typography variant="body2" sx={{ px: 0.5, py: 1, color: "text.secondary" }}>Chưa giao bài nào.</Typography>
            ) : null}
            {runs.map((run) => {
              const selected = selectedRunId === run.id;
              return (
                <ButtonBase
                  key={run.id}
                  onClick={() => setSelectedRunId(run.id)}
                  aria-current={selected ? "true" : undefined}
                  sx={{
                    display: "block",
                    width: "100%",
                    flexShrink: 0,
                    borderRadius: `${ergEnterpriseTokens.radius.control}px`,
                    bgcolor: selected ? ergEnterpriseTokens.color.primarySofter : "transparent",
                    color: selected ? "primary.main" : "text.primary",
                    px: 1.25,
                    py: 1,
                    textAlign: "left",
                    typography: "body2",
                    fontWeight: "fontWeightMedium",
                    "&:hover": selected ? undefined : { bgcolor: "action.hover" },
                  }}
                >
                  <Box component="span" sx={truncateSx}>{run.title}</Box>
                  <Box component="span" sx={{ ...truncateSx, typography: "caption", color: "text.secondary" }}>
                    {[run.subjectLabel, run.targetLevel].filter(Boolean).join(" · ")}
                  </Box>
                </ButtonBase>
              );
            })}
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ ...panelSx, display: "flex", minHeight: 0, minWidth: 0, flexDirection: "column" }}>
          <Box sx={{ flexShrink: 0, borderBottom: 1, borderColor: "divider", px: 2, pt: 1.5, pb: 1 }}>
            <Typography variant="subtitle1" component="h2" noWrap sx={{ fontWeight: "fontWeightBold" }}>{selectedRun?.title ?? "Chưa có bài đã giao"}</Typography>
            {runMeta || needsReviewCount > 0 ? (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {runMeta}
                {needsReviewCount > 0 ? (
                  <Box component="span" sx={{ color: "error.main", fontWeight: "fontWeightMedium" }}>
                    {runMeta ? " · " : ""}{needsReviewCount} bài cần chấm
                  </Box>
                ) : null}
              </Typography>
            ) : null}
            <Box sx={{ mt: 1, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
              <Tabs
                value={statusFilter}
                onChange={(_, value: ProgressStatus | typeof allStatusValue) => setStatusFilter(value)}
                variant="scrollable"
                scrollButtons={false}
                aria-label="Lọc theo trạng thái"
                sx={{ ...ergChipTabsSx, flex: "0 1 auto" }}
              >
                <Tab value={allStatusValue} label="Tất cả" />
                <Tab value="completed" label="Đã nộp" />
                <Tab value="inprogress" label="Đang làm" />
                <Tab value="notstarted" label="Chưa mở" />
              </Tabs>
              {hasMarks ? (
                <Tabs
                  value={view}
                  onChange={(_, value: ProgressView) => setView(value)}
                  variant="scrollable"
                  scrollButtons={false}
                  aria-label="Cách xem kết quả"
                  sx={{ ...ergChipTabsSx, flex: "0 1 auto" }}
                >
                  <Tab value="students" label="Theo học sinh" />
                  <Tab value="questions" label="Theo câu hỏi" />
                </Tabs>
              ) : null}
              <ErgSearchField
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Tìm học sinh"
                sx={{ minWidth: 200, flex: 1, width: "auto", ml: "auto", maxWidth: 320 }}
              />
            </Box>
          </Box>

          {hasMarks && view === "questions" ? (
            <Box sx={{ minHeight: 0, flex: 1, overflow: "auto" }}>
              <QuestionMarksMatrix rows={filteredRows} />
            </Box>
          ) : (
          <Box sx={{ minHeight: 0, flex: 1, overflow: "auto" }}>
            <Box component="ul" sx={{ m: 0, listStyle: "none", display: { xs: "grid", lg: "none" }, gap: 1, p: 1.5 }}>
              {filteredRows.map((row) => (
                <Box component="li" key={row.id} sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.control}px`, bgcolor: "background.paper", p: 1.5 }}>
                  <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" noWrap sx={{ fontWeight: "fontWeightMedium" }}>{row.name}</Typography>
                      <Typography variant="body2" noWrap sx={{ color: "text.secondary" }}>{[row.className, row.detail, row.timestamp].filter(Boolean).join(" · ")}</Typography>
                    </Box>
                    <ProgressStatusBadge row={row} />
                  </Box>
                  <Box sx={{ mt: 1, display: "flex", alignItems: "center", gap: 1 }}>
                    <ProgressBar row={row} />
                    <Typography variant="body2" sx={{ width: 64, textAlign: "right", fontWeight: "fontWeightMedium" }}>{scoreLabel(row, "—")}</Typography>
                  </Box>
                  {row.marks ? <Box sx={{ mt: 1 }}><QuestionMarksStrip current={row.current} marks={row.marks} /></Box> : null}
                </Box>
              ))}
            </Box>
            <ErgTable sx={{ display: { xs: "none", lg: "table" }, minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Học sinh</TableCell>
                  <TableCell>Lớp</TableCell>
                  <TableCell>Tiến độ</TableCell>
                  <TableCell align="center">Điểm</TableCell>
                  <TableCell>Trạng thái</TableCell>
                  <TableCell>Hoạt động cuối</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredRows.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{row.name}</TableCell>
                    <TableCell sx={{ color: "text.secondary" }}>{row.className}</TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <ProgressBar row={row} />
                      </Box>
                      {row.detail ? <Typography variant="caption" component="p" sx={{ color: "text.secondary" }}>{row.detail}</Typography> : null}
                      {row.marks ? <Box sx={{ mt: 0.5, maxWidth: 420 }}><QuestionMarksStrip current={row.current} marks={row.marks} size={12} /></Box> : null}
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: "fontWeightMedium" }}>{scoreLabel(row)}</TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <ProgressStatusBadge row={row} />
                        {reviewAttemptOf(row) ? (
                          <Button size="small" variant="outlined" onClick={() => setGrading({ attemptId: reviewAttemptOf(row) ?? "", studentName: row.name })}>
                            Chấm bài
                          </Button>
                        ) : null}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: "text.secondary" }}>{row.timestamp}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </ErgTable>
            {filteredRows.length === 0 ? (
              <Typography variant="body2" sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>
                {progressRows.length ? "Không có học sinh khớp bộ lọc." : "Chưa có học sinh nào trong bài này."}
              </Typography>
            ) : null}
          </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
}

type AssignmentProgressRecipient = LmsAssignmentProgressWorkspace["recipients"]["items"][number];
type AssignmentProgressAttempt = LmsAssignmentProgressWorkspace["attempts"]["items"][number];

function mapAssignmentProgressRows(
  workspace: LmsAssignmentProgressWorkspace,
  selectedClass?: ClassroomSnapshot,
): StudentProgressRow[] {
  const recipientRows = workspace.recipients.items.map((recipient, index) => {
    const attempt = recipient.latestAttempt ?? recipient.bestAttempt;
    const status = statusFromRecipient(recipient);
    const studentId = recipientStudentId(recipient);

    return {
      id: studentId || attempt?.studentId || `recipient-${index + 1}`,
      name: recipient.fullName || recipient.username || recipient.studentCode || studentId || "Học sinh",
      userId: recipient.authUserId || undefined,
      className: selectedClass?.className || recipient.academicClassId || workspace.assignment.academicClassId || "Lớp học",
      progress: progressPercentFromAttempt(attempt, status),
      ...rawScoreOf(attempt),
      status,
      timestamp: formatProgressTimestamp(attempt?.submittedAt || attempt?.updatedAt || recipient.updatedAt),
    } satisfies StudentProgressRow;
  });

  if (recipientRows.length) return recipientRows;

  return workspace.attempts.items.map((attempt, index) => {
    const status = statusFromAttempt(attempt);

    return {
      id: attempt.studentId || attempt.id || `attempt-${index + 1}`,
      name: attempt.studentId || `Học sinh ${index + 1}`,
      className: selectedClass?.className || workspace.assignment.academicClassId || "Lớp học",
      progress: progressPercentFromAttempt(attempt, status),
      ...rawScoreOf(attempt),
      status,
      timestamp: formatProgressTimestamp(attempt.submittedAt || attempt.updatedAt || attempt.startedAt),
    } satisfies StudentProgressRow;
  });
}

export function mapAssignmentReportRows(
  report: AssignmentReport,
  selectedClass?: ClassroomSnapshot,
): StudentProgressRow[] {
  return report.students.map((student, index) => {
    const status = statusFromReportStudent(student);
    const progress = progressPercentFromReportStudent(student, status);

    return {
      id: student.studentUserId || `report-student-${index + 1}`,
      name: student.studentName || student.studentUserId || "Học sinh",
      userId: student.studentUserId || undefined,
      className: selectedClass?.className || "Lớp học",
      progress,
      score: scoreFromReportStudent(student),
      status,
      timestamp: formatProgressTimestamp(student.submittedAt),
    } satisfies StudentProgressRow;
  });
}

export function resolveSelectedQuizVersionId(
  selectedRun?: AssignmentRun,
  workspace?: LmsAssignmentProgressWorkspace,
) {
  const resources = [...(workspace?.assignment.resources ?? [])].sort(
    (left, right) => (left.orderIndex ?? 0) - (right.orderIndex ?? 0),
  );
  return selectedRun?.quizVersionId || resources[0]?.quizVersionId || "";
}

export function summarizeQuestionAnalytics(report?: QuizQuestionAnalyticsReport) {
  if (!report?.questions.length) return null;
  const answeredQuestions = report.questions.filter((question) => question.answeredCount > 0);
  const source = answeredQuestions.length ? answeredQuestions : report.questions;
  const averageCorrectRate = Math.round(
    source.reduce((total, question) => total + question.correctRate, 0) / source.length,
  );
  return {
    averageCorrectRate,
    questionCount: report.questions.length,
  };
}

function recipientStudentId(recipient: AssignmentProgressRecipient) {
  return (recipient as AssignmentProgressRecipient & { studentId?: string | null }).studentId || recipient.id;
}

function statusFromRecipient(recipient: AssignmentProgressRecipient): ProgressStatus {
  const attempt = recipient.latestAttempt ?? recipient.bestAttempt;
  if (!attempt) return "notstarted";
  // As the server summary: a student who handed in once counts as handed in, even while retaking.
  if (statusFromAttempt(recipient.bestAttempt) === "completed" || statusFromAttempt(attempt) === "completed") return "completed";
  if (recipient.missing) return "notstarted";
  return statusFromAttempt(attempt);
}

/** Live frame over a snapshot row: an ended attempt turns it "Đã nộp"; a running one adds presence and counts. */
export function withLiveProgress(row: StudentProgressRow, liveRows: LiveRows, nowMs: number): StudentProgressRow {
  const live: LiveProgressRow | undefined = liveRows[row.id] ?? (row.userId ? liveRows[row.userId] : undefined);
  if (!live) return row;
  const marks = live.marks || undefined;
  if (row.status === "completed") return marks ? { ...row, marks } : row;
  const timestamp = live.lastActivityAt ? formatProgressTimestamp(live.lastActivityAt) : row.timestamp;
  const presence = livePresence(live, nowMs);
  // Scores stay on the snapshot: they come with the next "Làm mới".
  if (!presence) return { ...row, status: "completed", progress: 100, timestamp, marks };
  const total = live.total ?? 0;
  const answered = live.answered ?? 0;
  const position = typeof live.index === "number" && total ? `Câu ${Math.min(live.index + 1, total)}/${total}` : total ? `Đã làm ${answered}/${total}` : "";
  const tally = typeof live.correct === "number" ? `${live.correct} đúng · ${live.wrong ?? 0} sai` : "";
  return {
    ...row,
    status: "inprogress",
    presence,
    detail: [position, tally].filter(Boolean).join(" · ") || undefined,
    progress: total ? Math.round(Math.min(answered / total, 1) * 100) : row.progress,
    timestamp,
    marks,
    current: live.connected === true && typeof live.index === "number" ? live.index : undefined,
  };
}

/**
 * Sĩ số is the server's recipient total. With the whole roster on screen the other figures are counted from the
 * rows (so live changes show at once, one student once); otherwise the server summary, then the report.
 */
export function progressCounts(
  rows: StudentProgressRow[],
  workspace: LmsAssignmentProgressWorkspace | undefined,
  report: AssignmentReport | undefined,
  rosterRows: boolean,
) {
  const total = workspace?.recipients.totalItems || report?.totalRecipients || rows.length;
  const count = (status: ProgressStatus) => rows.filter((row) => row.status === status).length;
  if (rosterRows && rows.length >= total) {
    return { total, completed: count("completed"), inProgress: count("inprogress"), notStarted: count("notstarted") };
  }
  const completed = workspace?.summary.submittedCount ?? report?.submittedCount ?? count("completed");
  const inProgress = workspace?.summary.inProgressCount ?? report?.inProgressCount ?? count("inprogress");
  return { total, completed, inProgress, notStarted: Math.max(total - completed - inProgress, 0) };
}

function statusFromAttempt(attempt: AssignmentProgressAttempt | null | undefined): ProgressStatus {
  if (!attempt) return "notstarted";

  const normalizedStatus = attempt.status?.toLowerCase();
  if (
    attempt.submittedAt ||
    attempt.passed ||
    attempt.percent === 100 ||
    ["completed", "graded", "reviewed", "submitted"].includes(normalizedStatus ?? "")
  ) {
    return "completed";
  }

  if (["draft", "in_progress", "started", "running"].includes(normalizedStatus ?? "")) return "inprogress";
  return attempt.startedAt || attempt.updatedAt ? "inprogress" : "notstarted";
}

function progressPercentFromAttempt(attempt: AssignmentProgressAttempt | null | undefined, status: ProgressStatus) {
  const percent = scoreFromAttempt(attempt);
  if (status === "completed") return percent ?? 100;
  if (status === "inprogress") return Math.max(5, Math.min(percent ?? 50, 95));
  return 0;
}

function statusFromReportStudent(student: AssignmentReportStudentRow): ProgressStatus {
  const normalized = student.status?.toLowerCase();
  if (
    student.submittedAt ||
    student.passed ||
    student.percentComplete === 100 ||
    ["completed", "graded", "reviewed", "submitted"].includes(normalized ?? "")
  ) {
    return "completed";
  }

  if (["draft", "in_progress", "inprogress", "started", "running"].includes(normalized ?? "")) return "inprogress";
  if ((student.answeredCount ?? 0) > 0) return "inprogress";
  return "notstarted";
}

function progressPercentFromReportStudent(student: AssignmentReportStudentRow, status: ProgressStatus) {
  if (typeof student.percentComplete === "number") return Math.round(Math.max(0, Math.min(student.percentComplete, 100)));
  if (student.totalQuestions > 0) {
    return Math.round(Math.max(0, Math.min((student.answeredCount / student.totalQuestions) * 100, 100)));
  }
  if (status === "completed") return 100;
  if (status === "inprogress") return 50;
  return 0;
}

function scoreFromReportStudent(student: AssignmentReportStudentRow) {
  if (typeof student.score !== "number") return null;
  return Math.round(Math.max(0, Math.min(student.score, 100)));
}

/** The graded score on its own scale (800/1000) when the attempt carries one; otherwise the percentage (/100). */
function rawScoreOf(attempt: AssignmentProgressAttempt | null | undefined): Pick<StudentProgressRow, "score" | "scoreMax"> {
  if (attempt && typeof attempt.score === "number" && typeof attempt.maxScore === "number" && attempt.maxScore > 0) {
    return { score: Math.round(attempt.score), scoreMax: Math.round(attempt.maxScore) };
  }
  return { score: scoreFromAttempt(attempt) };
}

function scoreFromAttempt(attempt: AssignmentProgressAttempt | null | undefined) {
  if (!attempt) return null;
  if (typeof attempt.percent === "number") return Math.round(attempt.percent);
  if (typeof attempt.score === "number" && typeof attempt.maxScore === "number" && attempt.maxScore > 0) {
    return Math.round((attempt.score / attempt.maxScore) * 100);
  }
  if (typeof attempt.score === "number") return Math.round(attempt.score);
  return null;
}

export function formatProgressTimestamp(value?: string | null) {
  return formatShortDateTimeVi(value) || "—";
}

const panelSx = { borderRadius: 1, bgcolor: "background.paper" } as const;
const truncateSx = { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

function ProgressStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75 }}>
      <Typography component="dt" variant="body2" sx={{ color: "text.secondary" }}>{label}</Typography>
      <Typography component="dd" variant="subtitle1" sx={{ m: 0, fontWeight: "fontWeightBold", fontVariantNumeric: "tabular-nums" }}>
        {value}
        {hint ? <Box component="span" sx={{ ml: 0.5, typography: "caption", color: "text.secondary" }}>({hint})</Box> : null}
      </Typography>
    </Box>
  );
}

function ProgressStatusBadge({ row }: { row: Pick<StudentProgressRow, "presence" | "status"> }) {
  const { label, tone } = row.status === "inprogress" && row.presence
    ? presenceCopy[row.presence]
    : { label: progressStatusCopy[row.status], tone: row.status === "completed" ? "success" : row.status === "inprogress" ? "warning" : "neutral" } as const;
  return <ErgStatusChip dot={false} tone={tone} label={label} sx={{ flexShrink: 0 }} />;
}

/** Whether the rows follow the students live; when not, "Làm mới" is the way to update them. */
function LiveBadge({ status }: { status: RealtimeStatus }) {
  const [label, tone] = status === "open" ? ["Trực tiếp", "success"] as const : status === "connecting" ? ["Đang kết nối", "neutral"] as const : ["Mất kết nối", "error"] as const;
  return <ErgStatusChip tone={tone} label={label} sx={{ flexShrink: 0 }} />;
}

function ProgressBar({ row }: { row: StudentProgressRow }) {
  return (
    <>
      <LinearProgress
        variant="determinate"
        value={row.progress}
        color={row.status === "completed" ? "success" : "warning"}
        aria-label={`Tiến độ ${row.name}`}
        sx={{ height: 8, flex: 1, borderRadius: 0.75, bgcolor: "action.hover" }}
      />
      <Typography variant="body2" sx={{ width: 40, textAlign: "right", color: "text.secondary", fontWeight: "fontWeightBold" }}>{row.progress}%</Typography>
    </>
  );
}
