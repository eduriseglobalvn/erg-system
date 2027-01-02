import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { foldSearchText } from "@/domain/formatters/search-text";
import { QUERY_POLICIES } from "@/lib/query-policy";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import {
  loadLmsAssignmentProgressRoster,
  type LmsAssignmentProgressWorkspace,
} from "@/features/lms/api/lms-assignment-progress-api";
import { lmsAssignmentReadQueryKeys, lmsReadPersistMeta } from "@/features/lms/api/lms-assignment-command-query";
import { useInvalidateOnLiveAnswers, useLiveProgressQuestions } from "@/features/lms/api/lms-live-progress-api";
import {
  useAssignmentReportQuery,
  useQuizQuestionAnalyticsQuery,
  type AssignmentReport,
  type AssignmentReportStudentRow,
  type QuizQuestionAnalyticsReport,
} from "@/features/quiz-reports";
import type { AssignmentRun, ClassroomSnapshot, ClassroomStudent } from "@/domain/school/classroom-types";
import { sortByStudentName } from "@/domain/school/student-name-order";
import { hasApiBase } from "@/lib/api-client";
import type { RealtimeStatus } from "@/lib/realtime/realtime-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { reviewAttemptsByStudent } from "@/features/lms/api/lms-manual-grading-api";
import { AssignmentDeleteButton } from "@/features/lms/components/assignment-delete-button";
import { runLabel } from "@/features/lms/components/assignment-run-label";
import { AssignmentTimingDialog } from "@/features/lms/components/assignment-timing-dialog";
import { BulkRetakeButton } from "@/features/lms/components/live-progress/bulk-retake-button";
import { AssignmentProgressMobile } from "@/features/lms/components/assignment-progress-mobile";
import {
  livePresence,
  useAssignmentLiveProgress,
  type LiveProgressRow,
  type LiveRows,
} from "@/features/lms/components/assignment-progress-live";
import { ManualGradingDialog } from "@/features/lms/components/manual-grading-dialog";
import { QuestionMarksMatrix, QuestionMarksStrip } from "@/features/lms/components/assignment-progress-marks";
import { scoreLabel } from "@/features/lms/components/assignment-progress-mobile/progress-student-row";
import { packageIndexOf, reviewsByStudent, summarizeQuestions } from "@/features/lms/components/live-progress/live-answer-review";
import { LiveQuestionsView } from "@/features/lms/components/live-progress/live-questions-view";
import { activityNote, LetterGradeChip, LiveStudentsTable, ProgressStatusBadge } from "@/features/lms/components/live-progress/live-students-table";
import {
  byAttention,
  matchesFilter,
  needsAttention,
  type ProgressFilter,
  type ProgressStatus,
  type StudentProgressRow,
} from "@/features/lms/components/live-progress/progress-row";
import { StudentProgressDrawer, type ClassWrong } from "@/features/lms/components/live-progress/student-progress-drawer";
import { averageScoreLabel } from "@/features/lms/components/live-progress/class-overview-model";
import { LiveClassOverview } from "@/features/lms/components/live-progress/live-class-overview";
import { ConnectionPill, ProgressSummaryCard, type ConnectionState } from "@/features/lms/components/live-progress/progress-summary";
import { useLiveFeed } from "@/features/lms/components/live-progress/use-live-feed";
import { useLiveRemind } from "@/features/lms/components/live-progress/use-live-remind";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { useLmsMobileBreakpoint } from "@/features/lms/mobile/hooks/use-lms-mobile-breakpoint";
import { ASSIGNMENT_KIND_OPTIONS, assignmentKindOf } from "@/features/lms/components/assignment-kind";
import { AssignmentProgressExportControl } from "@/features/reporting/components/assignment-progress-export-control";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

type ProgressView = "class" | "students" | "questions";

export function HomeworkProgressPage({
  selectedClass,
  students,
  runs,
  initialRunId,
  onBack,
  frameTitle,
  frameDescription,
}: {
  selectedClass?: ClassroomSnapshot;
  students: ClassroomStudent[];
  runs: AssignmentRun[];
  initialRunId?: string | null;
  onBack: () => void;
  /** Desktop page header (the phone view has its own top bar). */
  frameTitle?: string;
  frameDescription?: ReactNode;
}) {
  const [selectedRunId, setSelectedRunId] = useState(
    initialRunId && runs.length && !runs.some((run) => run.id === initialRunId) ? "" : initialRunId || runs[0]?.id || "",
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProgressFilter>("all");
  const apiBacked = hasApiBase();
  const isMobile = useLmsMobileBreakpoint("(max-width: 767px)");
  const tenantId = getDefaultTenantId();

  useEffect(() => {
    // A link to an assignment this class does not have: show none and say so, never another one under its buttons.
    const nextRunId = initialRunId && runs.length ? (runs.some((run) => run.id === initialRunId) ? initialRunId : "") : runs[0]?.id || "";
    if (!nextRunId && !runs.length) return;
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
  // Answers behind the marks (teacher only, with keys): desktop chips, the drawer and "Theo câu hỏi".
  const answersQuery = useLiveProgressQuestions(apiBacked && selectedRunId ? selectedRunId : null);
  const packageIndex = useMemo(() => packageIndexOf(answersQuery.data), [answersQuery.data]);

  const selectedRun = runs.find((run) => run.id === selectedRunId);
  const linkMissing = Boolean(initialRunId && runs.length && !selectedRunId);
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
  const snapshotRows = useMemo(
    () => sortByStudentName(graphQlRows.length ? graphQlRows : reportRows, (row) => row.name),
    [graphQlRows, reportRows],
  );
  const progressRows = useMemo(
    () => (apiBacked ? snapshotRows.map((row) => withLiveProgress(row, live.rows, live.now, packageIndex)) : fallbackRows),
    [apiBacked, snapshotRows, live.rows, live.now, fallbackRows, packageIndex],
  );
  const reviews = useMemo(() => reviewsByStudent(answersQuery.data), [answersQuery.data]);
  const questionSummaries = useMemo(() => summarizeQuestions(reviews), [reviews]);
  const classWrong: ClassWrong = useMemo(
    () => new Map(questionSummaries.map((question) => [question.questionId, { wrong: question.wrong, answered: question.answered }])),
    [questionSummaries],
  );
  const reviewsOf = (row: StudentProgressRow) => reviews.get(row.id) ?? (row.userId ? reviews.get(row.userId) : undefined);
  // Essay answers wait for the teacher: the row of such a hand-in opens the grading dialog (BUG-D-004).
  const reviewAttempts = useMemo(() => reviewAttemptsByStudent(progressQuery.data), [progressQuery.data]);
  const [grading, setGrading] = useState<{ attemptId: string; studentName: string } | null>(null);
  const gradeAction = (row: Pick<StudentProgressRow, "id" | "name" | "userId">) => {
    const attemptId = reviewAttempts.get(row.id) ?? (row.userId ? reviewAttempts.get(row.userId) : undefined);
    return attemptId ? () => setGrading({ attemptId, studentName: row.name }) : undefined;
  };
  const [editingTiming, setEditingTiming] = useState(false);
  const [view, setView] = useState<ProgressView>("class");
  const [openStudentId, setOpenStudentId] = useState<string | null>(null);
  // The student list colours its chips from the live marks; the answers show in the other views and in the drawer.
  useInvalidateOnLiveAnswers(apiBacked && selectedRunId ? selectedRunId : null, live.rows, view !== "students" || isMobile || Boolean(openStudentId));
  const openRow = openStudentId ? progressRows.find((row) => row.id === openStudentId || row.userId === openStudentId) : undefined;
  const hasMarks = progressRows.some((row) => row.marks);
  const canViewQuestions = hasMarks || questionSummaries.length > 0;
  const attentionCount = progressRows.filter(needsAttention).length;
  const filteredRows = useMemo(() => {
    const normalizedSearch = foldSearchText(searchTerm);
    return byAttention(progressRows.filter((row) =>
      (!normalizedSearch || foldSearchText(row.name).includes(normalizedSearch) || foldSearchText(row.className).includes(normalizedSearch))
      && matchesFilter(row, statusFilter)));
  }, [progressRows, searchTerm, statusFilter]);
  const pendingRows = useMemo(() => progressRows.filter((row) => row.status !== "completed"), [progressRows]);
  const reminder = useLiveRemind(apiBacked ? selectedRunId || null : null, pendingRows);
  const { total, completed, inProgress, notStarted } = progressCounts(
    progressRows,
    progressQuery.data,
    assignmentReportQuery.data,
    graphQlRows.length > 0,
    graphQlRows.length > 0 && graphQlRows.length < (progressQuery.data?.recipients.items.length ?? 0),
  );
  // Hand-ins reach this page up to 30 s (BE cache) + 15 s (staleTime) late: let the teacher see the age and reload.
  const updatedAt = Math.max(progressQuery.dataUpdatedAt, assignmentReportQuery.dataUpdatedAt);
  const updatedLabel = updatedAt ? `Cập nhật lúc ${formatDateTimeVi(updatedAt)}` : "";
  const refreshing = progressQuery.isFetching || assignmentReportQuery.isFetching;
  const refresh = apiBacked && selectedRunId
    ? () => { void progressQuery.refetch(); void assignmentReportQuery.refetch(); }
    : undefined;
  // Live frames make it "Trực tiếp"; without them the page reloads every 15 s, and only a failed reload is "Mất kết nối".
  const connection: ConnectionState = live.status === "open" && !live.rejected ? "live" : progressQuery.isError ? "lost" : "reconnecting";
  const [liveAt, setLiveAt] = useState(0);
  useEffect(() => { if (Object.keys(live.rows).length) setLiveAt(Date.now()); }, [live.rows]);
  const freshAt = Math.max(updatedAt, connection === "live" ? liveAt : 0);
  const refreshRef = useRef(refresh);
  useEffect(() => { refreshRef.current = refresh; });
  const canPoll = Boolean(apiBacked && selectedRunId);
  useEffect(() => {
    if (!canPoll) return;
    // Live rows carry the answers and a hand-in reloads the scores by itself: while live this is only a safety net.
    let missed = false;
    const reload = () => {
      missed = document.visibilityState === "hidden";
      if (!missed) refreshRef.current?.();
    };
    const catchUp = () => { if (missed) reload(); };
    const timer = setInterval(reload, connection === "live" ? 120_000 : 15_000);
    document.addEventListener("visibilitychange", catchUp);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", catchUp);
    };
  }, [canPoll, connection]);
  const feed = useLiveFeed(selectedRunId, progressRows);
  const needsReviewCount = assignmentReportQuery.data?.needsReviewCount ?? progressQuery.data?.summary.needsReviewCount ?? selectedRun?.needsReviewCount ?? 0;
  const liveBadge = live.status && !live.rejected ? <LiveBadge status={live.status} /> : null;

  const drawer = openRow && selectedRunId ? (
    <StudentProgressDrawer
      assignmentId={selectedRunId}
      assignmentKind={selectedRun?.kind}
      classWrong={classWrong}
      key={openRow.id}
      onClose={() => setOpenStudentId(null)}
      reviews={reviewsOf(openRow)}
      row={openRow}
    />
  ) : null;
  const timingDialog = editingTiming && selectedRunId ? (
    <AssignmentTimingDialog
      assignmentId={selectedRunId}
      dueAt={progressQuery.data?.assignment.dueAt}
      maxDurationMinutes={progressQuery.data?.assignment.maxDurationMinutes}
      onClose={() => setEditingTiming(false)}
      testing={assignmentKindOf(selectedRun?.kind) === "testing"}
      resultsAtRisk={assignmentKindOf(selectedRun?.kind) === "testing" && (progressQuery.data?.summary.submittedCount ?? 0) > 0}
      startAt={selectedRun?.startAt}
    />
  ) : null;
  const timingButton = apiBacked && selectedRunId ? (
    <Button variant="outlined" size="small" startIcon={<ScheduleOutlinedIcon />} onClick={() => setEditingTiming(true)}>
      Đổi thời gian
    </Button>
  ) : null;
  const missingNotice = (
    <Alert severity="warning">
      {`Bài trong đường dẫn này không thuộc ${selectedClass?.className ? `lớp ${selectedClass.className.replace(/^Lớp\s+/i, "")}` : "lớp đang chọn"} hoặc đã bị thu hồi. Hãy chọn một bài khác trong danh sách, hoặc đổi sang lớp được giao bài đó.`}
    </Alert>
  );
  const manageButtons = (size: "small" | "medium") => apiBacked && selectedRunId ? (
    <>
      {assignmentKindOf(selectedRun?.kind) === "testing" ? <BulkRetakeButton assignmentId={selectedRunId} key={`retake-${selectedRunId}`} rows={progressRows} size={size} /> : null}
      <AssignmentDeleteButton assignmentId={selectedRunId} onRevoked={onBack} key={`delete-${selectedRunId}`} rows={progressRows} size={size} title={selectedRun?.title} />
    </>
  ) : null;
  const names = new Map(progressRows.flatMap((row) => [[row.id, row.name], ...(row.userId ? [[row.userId, row.name]] : [])] as Array<[string, string]>));

  if (isMobile) {
    const loading = apiBacked && (progressQuery.isLoading || assignmentReportQuery.isLoading) && !progressRows.length;
    const failed = apiBacked && progressQuery.isError && assignmentReportQuery.isError && !progressRows.length;
    return (
      <>
      {grading ? (
        <ManualGradingDialog attemptId={grading.attemptId} key={grading.attemptId} onClose={() => setGrading(null)} onGraded={() => refresh?.()} studentName={grading.studentName} />
      ) : null}
      {timingDialog}
      {linkMissing ? missingNotice : null}
      <AssignmentProgressMobile
        actions={timingButton ? (
          <>
            {timingButton}
            {manageButtons("small")}
            <AssignmentProgressExportControl assignmentId={selectedRunId} classId={selectedClass?.id} />
          </>
        ) : undefined}
        questionsView={canViewQuestions ? (
          questionSummaries.length
            ? <LiveQuestionsView names={names} onOpenStudent={setOpenStudentId} questions={questionSummaries} />
            : <QuestionMarksMatrix rows={progressRows} />
        ) : undefined}
        classLabel={selectedClass?.className}
        counts={{ completed, inProgress, needsReview: needsReviewCount, notStarted, total }}
        gradeAction={gradeAction}
        liveBadge={liveBadge}
        onBack={onBack}
        onOpen={(row) => setOpenStudentId(row.id)}
        onRefresh={refresh}
        onSelectRun={setSelectedRunId}
        refreshing={refreshing}
        reminder={reminder}
        rows={progressRows}
        run={selectedRun}
        runs={runs}
        status={failed ? "error" : loading ? "loading" : "ready"}
        updatedLabel={updatedLabel}
      />
      {drawer}
      </>
    );
  }

  const exportDisabledReason = !selectedRunId
    ? "Chọn một bài đã giao để xuất danh sách nộp bài."
    : !apiBacked
      ? "Cần kết nối máy chủ để xuất CSV."
      : "";

  const questionCount = questionAnalyticsSummary?.questionCount || packageIndex.size;
  const dueAt = progressQuery.data?.assignment.dueAt ?? selectedRun?.dueAt;
  const runLine = [questionCount ? `${questionCount} câu` : "", dueLine(dueAt) || selectedRun?.dueLabel].filter(Boolean).join(" · ");
  const hardest = questionSummaries.reduce<(typeof questionSummaries)[number] | undefined>((top, q) => (q.wrong > (top?.wrong ?? 0) ? q : top), undefined);

  const actions = (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
      {timingDialog}
      {apiBacked && selectedRunId ? (
        <Button variant="outlined" startIcon={<ScheduleOutlinedIcon />} onClick={() => setEditingTiming(true)}>Đổi thời gian</Button>
      ) : null}
      {manageButtons("medium")}
      <Tooltip title={exportDisabledReason} disableHoverListener={!exportDisabledReason}>
        <span>
          <AssignmentProgressExportControl assignmentId={selectedRunId} classId={selectedClass?.id} />
        </span>
      </Tooltip>
      {apiBacked && pendingRows.length ? (
        <Tooltip title={reminder.disabledReason} disableHoverListener={!reminder.disabledReason}>
          <span>
            <ErgButton disabled={Boolean(reminder.disabledReason)} loading={reminder.isPending} onClick={reminder.remind} startIcon={<NotificationsActiveOutlinedIcon />} variant="contained">
              {`Nhắc ${pendingRows.length} em chưa nộp`}
            </ErgButton>
          </span>
        </Tooltip>
      ) : null}
    </Box>
  );

  return (
    <TeacherPageFrame actions={actions} description={selectedRun && selectedClass ? <>{`${selectedClass.className} · `}{frameDescription}</> : frameDescription} title={selectedRun?.title ?? frameTitle ?? "Tiến độ học tập"}>
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
      {grading ? (
        <ManualGradingDialog
          attemptId={grading.attemptId}
          key={grading.attemptId}
          onClose={() => setGrading(null)}
          onGraded={() => refresh?.()}
          studentName={grading.studentName}
        />
      ) : null}
      {drawer}
      {linkMissing ? missingNotice : null}
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.25, typography: "body2", color: "text.secondary" }}>
        <Button onClick={onBack} size="small" startIcon={<ArrowBackRoundedIcon />} variant="text">Bài đã giao</Button>
        {runs.length ? (
          <Select
            inputProps={{ "aria-label": "Bài đã giao" }}
            onChange={(event) => setSelectedRunId(String(event.target.value))}
            size="small"
            sx={{ bgcolor: "background.paper", borderRadius: `${ergEnterpriseTokens.radius.control}px`, color: "text.primary", fontWeight: "fontWeightBold", maxWidth: 420, minWidth: 220 }}
            displayEmpty={linkMissing}
            value={selectedRun?.id ?? ""}
          >
            {linkMissing ? <MenuItem disabled value="">Chọn bài đã giao</MenuItem> : null}
            {runs.map((run) => <MenuItem key={run.id} value={run.id}>{runLabel(run, runs)}</MenuItem>)}
          </Select>
        ) : <Typography variant="body2">Chưa giao bài nào.</Typography>}
        {selectedRun ? <AssignmentKindChip kind={selectedRun.kind} /> : null}
        {runLine ? <span>{runLine}</span> : null}
        {needsReviewCount > 0 ? <Box component="span" sx={{ color: "error.main", fontWeight: "fontWeightMedium" }}>{needsReviewCount} bài cần chấm</Box> : null}
        {apiBacked && selectedRunId ? (
          <Box sx={{ ml: "auto" }}>
            <ConnectionPill onRetry={refresh} state={connection} updatedAt={freshAt} />
          </Box>
        ) : null}
      </Box>

      <ProgressSummaryCard
        attention={attentionCount}
        average={averageScoreLabel(progressRows)}
        counts={{ completed, inProgress, notStarted, total }}
        topWrong={hardest ? `Câu ${hardest.number} · ${hardest.wrong} em` : "—"}
      />

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
              <Tabs
                value={view}
                onChange={(_, value: ProgressView) => setView(value)}
                variant="scrollable"
                scrollButtons={false}
                aria-label="Cách xem"
                sx={{ ...ergChipTabsSx, flex: "0 1 auto" }}
              >
                <Tab value="class" label="Cả lớp" />
                <Tab value="students" label="Theo học sinh" />
                {canViewQuestions ? <Tab value="questions" label="Theo câu hỏi" /> : null}
              </Tabs>
              {view === "students" ? (
                <Tabs
                  value={statusFilter}
                  onChange={(_, value: ProgressFilter) => setStatusFilter(value)}
                  variant="scrollable"
                  scrollButtons={false}
                  aria-label="Lọc theo trạng thái"
                  sx={{ ...ergChipTabsSx, flex: "0 1 auto" }}
                >
                  <Tab value="all" label="Tất cả" />
                  <Tab value="attention" label={`Cần chú ý (${attentionCount})`} />
                  <Tab value="inprogress" label="Đang làm" />
                  <Tab value="completed" label="Đã nộp" />
                  <Tab value="notstarted" label="Chưa mở" />
                </Tabs>
              ) : null}
              {view === "students" ? (
                <ErgSearchField
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Tìm học sinh"
                  sx={{ minWidth: 200, flex: 1, width: "auto", ml: "auto", maxWidth: 320 }}
                />
              ) : null}
      </Box>

      {view === "class" ? (
        <LiveClassOverview
          dueLine={dueLine(dueAt) ? `${dueLine(dueAt).replace(/^h/, "H")}.` : ""}
          feed={feed}
          onAllQuestions={() => setView("questions")}
          onOpen={setOpenStudentId}
          questions={questionSummaries}
          remind={reminder}
          rows={progressRows}
        />
      ) : view === "questions" && canViewQuestions ? (
        <Paper variant="outlined" sx={{ ...panelSx, minWidth: 0, overflow: "auto" }}>
              {questionSummaries.length
                ? <LiveQuestionsView names={names} onOpenStudent={setOpenStudentId} questions={questionSummaries} />
                : <QuestionMarksMatrix rows={filteredRows} />}
        </Paper>
      ) : (
        <Paper variant="outlined" sx={{ ...panelSx, minWidth: 0, overflow: "auto" }}>
            <Box component="ul" sx={{ m: 0, listStyle: "none", display: { xs: "grid", lg: "none" }, gap: 1, p: 1.5 }}>
              {filteredRows.map((row) => {
                const note = activityNote(row);
                return (
                  <Box component="li" key={row.id} sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.control}px`, bgcolor: "background.paper", p: 1.5 }}>
                    <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1 }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Button onClick={() => setOpenStudentId(row.id)} size="small" variant="text" sx={{ fontWeight: "fontWeightMedium", minWidth: 0, px: 0.5 }}>{row.name}</Button>
                        <Typography variant="body2" noWrap sx={{ color: "text.secondary", px: 0.5 }}>{[row.className, row.detail ?? `${row.progress}%`, row.timestamp].filter(Boolean).join(" · ")}</Typography>
                        {note ? <Typography variant="caption" component="p" sx={{ color: "error.main", px: 0.5 }}>{note}</Typography> : null}
                      </Box>
                      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 0.5 }}>
                        <ProgressStatusBadge row={row} />
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <Typography variant="body2" sx={{ fontWeight: "fontWeightMedium" }}>{scoreLabel(row, "—")}</Typography>
                          <LetterGradeChip row={row} />
                        </Box>
                      </Box>
                    </Box>
                    {row.marks ? <Box sx={{ mt: 1 }}><QuestionMarksStrip current={row.current} marks={row.marks} /></Box> : null}
                  </Box>
                );
              })}
            </Box>
            <LiveStudentsTable classWrong={classWrong} onGrade={gradeAction} onOpen={(row) => setOpenStudentId(row.id)} reviewsOf={reviewsOf} rows={filteredRows} />
            {filteredRows.length === 0 ? (
              <Typography variant="body2" sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>
                {progressRows.length ? "Không có học sinh khớp bộ lọc." : "Chưa có học sinh nào trong bài này."}
              </Typography>
            ) : null}
        </Paper>
      )}
    </Box>
    </TeacherPageFrame>
  );
}

/** "hạn nộp 14/12 23:59 · còn 7 ngày" (or "đã quá hạn"); "" without a due time. */
export function dueLine(dueAt: string | null | undefined, now = Date.now()) {
  const at = dueAt ? Date.parse(dueAt) : Number.NaN;
  if (Number.isNaN(at)) return "";
  const left = at - now;
  const rest = left <= 0 ? "đã quá hạn" : left < 86_400_000 ? `còn ${Math.max(1, Math.round(left / 3_600_000))} giờ` : `còn ${Math.ceil(left / 86_400_000)} ngày`;
  return `hạn nộp ${formatShortDateTimeVi(dueAt)} · ${rest}`;
}

type AssignmentProgressRecipient = LmsAssignmentProgressWorkspace["recipients"]["items"][number];
type AssignmentProgressAttempt = LmsAssignmentProgressWorkspace["attempts"]["items"][number];

export function mapAssignmentProgressRows(
  workspace: LmsAssignmentProgressWorkspace,
  selectedClass?: ClassroomSnapshot,
): StudentProgressRow[] {
  const recipientRows = classRecipients(workspace, selectedClass).map((recipient, index) => {
    const status = statusFromRecipient(recipient);
    // A handed-in student retaking has an empty latest attempt; the row shows the best hand-in (Luyện tập keeps the best).
    const best = recipient.bestAttempt;
    const attempt = status === "completed" && statusFromAttempt(best) === "completed" ? best : recipient.latestAttempt ?? best;
    const studentId = recipientStudentId(recipient);

    return {
      id: studentId || attempt?.studentId || `recipient-${index + 1}`,
      name: recipient.fullName || recipient.username || recipient.studentCode || studentId || "Học sinh",
      userId: recipient.authUserId || undefined,
      className: selectedClass?.className || recipient.academicClassId || workspace.assignment.academicClassId || "Lớp học",
      progress: progressPercentFromAttempt(attempt, status),
      ...(status === "completed" ? rawScoreOf(attempt) : { score: null }),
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
      ...(status === "completed" ? rawScoreOf(attempt) : { score: null }),
      status,
      timestamp: formatProgressTimestamp(attempt.submittedAt || attempt.updatedAt || attempt.startedAt),
    } satisfies StudentProgressRow;
  });
}

/**
 * One assignment can go to several classes; the roster then holds them all. Keep the chosen class only (BUG-119),
 * unless no recipient carries its id (old data), where the whole roster stays.
 */
function classRecipients(workspace: LmsAssignmentProgressWorkspace, selectedClass?: ClassroomSnapshot) {
  const items = workspace.recipients.items;
  const own = selectedClass ? items.filter((recipient) => recipient.academicClassId === selectedClass.id) : [];
  return own.length ? own : items;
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
export function withLiveProgress(
  row: StudentProgressRow,
  liveRows: LiveRows,
  nowMs: number,
  packageIndex?: ReadonlyMap<string, number>,
): StudentProgressRow {
  const live: LiveProgressRow | undefined = liveRows[row.id] ?? (row.userId ? liveRows[row.userId] : undefined);
  if (!live) return row;
  const marks = live.marks || undefined;
  const presence = livePresence(live, nowMs);
  if (row.status === "completed") {
    // A redo handed in again: the roster is cached server-side (30 s), so take the score from the ended live row.
    // shortcut: the live row has no graded score, so it is correct/total (no essay weights); the higher of the two stays, as Luyện tập keeps the best.
    const total = live.total ?? 0;
    const liveScore = !presence && total > 0 && typeof live.correct === "number" ? Math.round((live.correct / total) * (row.scoreMax ?? 100)) : null;
    const score = liveScore !== null && liveScore > (row.score ?? -1) ? liveScore : row.score;
    const timestamp = !presence && live.lastActivityAt ? formatProgressTimestamp(live.lastActivityAt) : row.timestamp;
    const integrity = live.integrity ?? row.integrity;
    return marks || score !== row.score || timestamp !== row.timestamp || integrity !== row.integrity
      ? { ...row, marks: marks ?? row.marks, score, timestamp, integrity }
      : row;
  }
  const timestamp = live.lastActivityAt ? formatProgressTimestamp(live.lastActivityAt) : row.timestamp;
  // Scores stay on the snapshot: they come with the next "Làm mới".
  if (!presence) return { ...row, status: "completed", progress: 100, timestamp, marks, integrity: live.integrity ?? undefined };
  const total = live.total ?? 0;
  const answered = live.answered ?? 0;
  const position = typeof live.index === "number" && total ? `Câu ${Math.min(live.index + 1, total)}/${total}` : total ? `Đã làm ${answered}/${total}` : "";
  const tally = typeof live.correct === "number" ? `${live.correct} đúng · ${live.wrong ?? 0} sai` : "";
  return {
    ...row,
    status: "inprogress",
    presence,
    opens: live.opens,
    tabLeaves: live.tabLeaves,
    detail: [position, tally].filter(Boolean).join(" · ") || undefined,
    progress: total ? Math.round(Math.min(answered / total, 1) * 100) : row.progress,
    timestamp,
    marks,
    current: live.connected === true ? currentInPackage(live, packageIndex) : undefined,
  };
}

/**
 * The grid is in package order; the player's index is in the student's (maybe shuffled) order. The runtime question
 * id places it; an old player sends no id, and only then the index is used (right for an unshuffled quiz).
 */
function currentInPackage(live: LiveProgressRow, packageIndex: ReadonlyMap<string, number> | undefined) {
  if (live.question) return packageIndex?.get(live.question);
  return typeof live.index === "number" ? live.index : undefined;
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
  classScoped = false,
) {
  // A roster cut to one class (BUG-119): the server totals count every class, so count the rows.
  const total = classScoped ? rows.length : workspace?.recipients.totalItems || report?.totalRecipients || rows.length;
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
    // One decimal stays: 9,5/10 must not read as 10/10.
    return { score: Math.round(attempt.score * 10) / 10, scoreMax: Math.round(attempt.maxScore) };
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

const panelSx = { borderRadius: `${ergEnterpriseTokens.radius.card}px`, bgcolor: "background.paper" } as const;

/** Whether the rows follow the students live; when not, "Làm mới" is the way to update them. */
function LiveBadge({ status }: { status: RealtimeStatus }) {
  const [label, tone] = status === "open" ? ["Trực tiếp", "success"] as const : status === "connecting" ? ["Đang kết nối", "neutral"] as const : ["Mất kết nối", "error"] as const;
  return <ErgStatusChip tone={tone} label={label} sx={{ flexShrink: 0 }} />;
}

/** Luyện tập / Kiểm tra, as the teacher chose when assigning; anything not marked testing is training (server default). */
export function AssignmentKindChip({ kind }: { kind?: string | null }) {
  const value = assignmentKindOf(kind);
  const label = ASSIGNMENT_KIND_OPTIONS.find((option) => option.value === value)?.label ?? "";
  return <ErgStatusChip tone={value === "testing" ? "info" : "success"} label={label} sx={{ flexShrink: 0 }} />;
}
