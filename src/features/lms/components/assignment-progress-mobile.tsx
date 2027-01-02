import { useState, type ReactNode } from "react";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { AppSelect } from "@/components/erg-mui/app-select";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgRing } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState, ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ergChipTabsSx, ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { ergMobileDockAnchor } from "@/components/portal/erg-mobile-dock";
import { foldSearchText } from "@/domain/formatters/search-text";
import type { AssignmentRun } from "@/domain/school/classroom-types";
import { runLabel } from "@/features/lms/components/assignment-run-label";
import { type ProgressMobileRow, ProgressStudentRow } from "@/features/lms/components/assignment-progress-mobile/progress-student-row";
import type { LiveRemind } from "@/features/lms/components/live-progress/use-live-remind";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

/** Footer bar: 12px + 52px button + 12px, plus one caption line for the reason it is disabled. */
const FOOTER_RESERVE = 112;

type Segment = "pending" | "inprogress" | "completed";

type Props = {
  /** The desktop strip's run actions ("Đổi thời gian", "Xuất CSV"), shown under the run card. */
  actions?: ReactNode;
  classLabel?: string;
  /** Server totals for the header (the list below may be one page of them). */
  counts: { completed: number; inProgress: number; needsReview: number; notStarted: number; total: number };
  /** "Trực tiếp" / "Mất kết nối" while the rows follow the students live. */
  liveBadge?: ReactNode;
  onBack: () => void;
  /** Opens the student's detail sheet. */
  onOpen?: (row: ProgressMobileRow) => void;
  /** Opens essay grading for a row whose hand-in waits for the teacher; absent for the other rows. */
  gradeAction?: (row: ProgressMobileRow) => (() => void) | undefined;
  /** Absent when there is nothing to reload (no server, no assignment). */
  onRefresh?: () => void;
  /** Switches the assignment shown; the picker appears with more than one run. */
  onSelectRun?: (runId: string) => void;
  /** The desktop "Theo câu hỏi" view; the view switch appears only when it is given. */
  questionsView?: ReactNode;
  refreshing?: boolean;
  /** "Nhắc" for the students who have not handed in (the page owns it, so phone and desktop send the same way). */
  reminder: Pick<LiveRemind, "disabledReason" | "isPending" | "remind">;
  rows: ProgressMobileRow[];
  run?: AssignmentRun;
  runs?: AssignmentRun[];
  status: "loading" | "error" | "ready";
  /** "Cập nhật lúc …" for the data on screen; "" before the first load. */
  updatedLabel?: string;
};

/** Phone "Tiến độ học tập" (canvas N10) on the desktop page's queries: ring, counts, segmented list, sticky "Nhắc". */
export function AssignmentProgressMobile({ actions, classLabel, counts, gradeAction, liveBadge, onBack, onOpen, onRefresh, onSelectRun, questionsView, refreshing, reminder, rows, run, runs = [], status, updatedLabel }: Props) {
  const [segment, setSegment] = useState<Segment>("pending");
  const [view, setView] = useState<"students" | "questions">("students");
  const [search, setSearch] = useState("");
  const pending = rows.filter((row) => row.status !== "completed");
  const inProgress = rows.filter((row) => row.status === "inprogress");
  const completed = rows.filter((row) => row.status === "completed");
  const term = foldSearchText(search);
  // Search narrows the list only: tab counts and "Nhắc" keep covering the whole class.
  const visible = (segment === "pending" ? pending : segment === "inprogress" ? inProgress : completed)
    .filter((row) => !term || foldSearchText(row.name).includes(term));
  const showQuestions = Boolean(questionsView) && view === "questions";
  const showFooter = status === "ready" && Boolean(run) && pending.length > 0;
  const percent = counts.total ? Math.round((counts.completed / counts.total) * 100) : 0;

  let body;
  if (!run) {
    body = <ErgEmptyState description="Giao bài cho lớp để theo dõi tiến độ tại đây." icon={<AssignmentOutlinedIcon />} title="Chưa có bài đã giao" />;
  } else if (status === "loading") {
    body = <ContentPendingSkeleton />;
  } else if (status === "error") {
    body = <ErgErrorState description="Kiểm tra kết nối rồi mở lại trang." title="Không tải được tiến độ bài" />;
  } else {
    body = (
      <>
        <Paper sx={{ display: "flex", flexDirection: "column", gap: 1.5, p: 2 }} variant="outlined">
          <Box sx={{ minWidth: 0 }}>
            <Typography color="text.secondary" variant="caption" component="p">{[classLabel, run.dueLabel].filter(Boolean).join(" · ")}</Typography>
            {updatedLabel ? <Typography color="text.secondary" variant="caption" component="p">{updatedLabel}</Typography> : null}
          </Box>
          {liveBadge ? <Box>{liveBadge}</Box> : null}
          <Box sx={{ alignItems: "center", display: "flex", gap: 2 }}>
            <ErgRing label={`Đã nộp ${percent}%`} percent={percent} size={84} stroke={8}>
              <Typography aria-hidden component="span" sx={{ fontVariantNumeric: "tabular-nums" }} variant="subtitle1">{percent}%</Typography>
            </ErgRing>
            <Box sx={{ display: "grid", flex: 1, gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              <Stat label="Đã nộp" value={`${counts.completed} / ${counts.total}`} />
              <Stat label="Đang làm" value={counts.inProgress} />
              <Stat label="Chưa mở" value={counts.notStarted} />
              <Stat label="Cần chấm" tone={counts.needsReview ? "error.main" : undefined} value={counts.needsReview} />
            </Box>
          </Box>
          {actions ? <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, "& > *": { flex: "1 1 auto" } }}>{actions}</Box> : null}
        </Paper>

        {questionsView ? (
          <Tabs aria-label="Cách xem kết quả" onChange={(_, next: "students" | "questions") => setView(next)} scrollButtons={false} sx={ergChipTabsSx} value={view} variant="scrollable">
            <Tab label="Theo học sinh" value="students" />
            <Tab label="Theo câu hỏi" value="questions" />
          </Tabs>
        ) : null}

        {showQuestions ? (
          <Paper sx={{ overflowX: "auto" }} variant="outlined">{questionsView}</Paper>
        ) : (
          <>
            <Tabs aria-label="Lọc học sinh" onChange={(_, next: Segment) => setSegment(next)} sx={ergSegmentedTabsSx} value={segment} variant="fullWidth">
              <Tab label={`Chưa nộp ${pending.length}`} value="pending" />
              <Tab label={`Đang làm ${inProgress.length}`} value="inprogress" />
              <Tab label={`Đã nộp ${completed.length}`} value="completed" />
            </Tabs>

            <ErgSearchField onChange={(event) => setSearch(event.target.value)} placeholder="Tìm học sinh" value={search} />

            <Paper sx={{ overflow: "hidden" }} variant="outlined">
              {visible.length ? (
                <Box aria-label="Danh sách học sinh" component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
                  {visible.map((row) => <ProgressStudentRow key={row.id} onGrade={gradeAction?.(row)} onOpen={onOpen ? () => onOpen(row) : undefined} row={row} />)}
                </Box>
              ) : (
                <Typography color="text.secondary" sx={{ p: 2, textAlign: "center" }} variant="body2">
                  {term ? "Không có học sinh khớp tìm kiếm." : "Không có học sinh nào ở mục này."}
                </Typography>
              )}
            </Paper>
          </>
        )}
      </>
    );
  }

  return (
    <Box sx={{ bgcolor: "background.default", color: "text.primary", minWidth: 0, overflowX: "hidden" }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, minHeight: 60, pb: 1, pt: 1.5, px: 1 }}>
        <ErgIconButton label="Quay lại" onClick={onBack}><ArrowBackIcon /></ErgIconButton>
        <Typography component="h1" noWrap sx={{ flex: 1, minWidth: 0 }} variant="h4">{run?.title ?? "Tiến độ học tập"}</Typography>
        {onRefresh ? <ErgIconButton label="Làm mới" onClick={refreshing ? undefined : onRefresh}><RefreshIcon /></ErgIconButton> : null}
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pb: showFooter ? `${FOOTER_RESERVE}px` : 2, pt: 0.5, px: 2 }}>
        {onSelectRun && runs.length && (runs.length > 1 || !run) ? (
          <AppSelect aria-label="Chọn bài đã giao" onChange={(event) => onSelectRun(event.target.value)} style={{ width: "100%" }} value={run?.id ?? ""}>
            {run ? null : <option disabled value="">Chọn bài đã giao</option>}
            {runs.map((item) => <option key={item.id} value={item.id}>{runLabel(item, runs)}</option>)}
          </AppSelect>
        ) : null}
        {body}
      </Box>

      {showFooter ? (
        <Box
          sx={{
            bgcolor: "background.paper",
            borderTop: `1px solid ${ergEnterpriseTokens.color.border}`,
            bottom: ergMobileDockAnchor(8),
            left: 0,
            position: "fixed",
            pb: 1.5,
            pt: 1.5,
            px: 2,
            right: 0,
            zIndex: (theme) => theme.zIndex.appBar + 1,
          }}
        >
          {reminder.disabledReason ? (
            <Typography color="text.secondary" component="p" id="progress-remind-reason" sx={{ mb: 1 }} variant="caption">
              {reminder.disabledReason}
            </Typography>
          ) : null}
          <ErgButton
            aria-describedby={reminder.disabledReason ? "progress-remind-reason" : undefined}
            disabled={Boolean(reminder.disabledReason)}
            fullWidth
            loading={reminder.isPending}
            onClick={reminder.remind}
            size="large"
            startIcon={<NotificationsActiveOutlinedIcon />}
            variant="contained"
          >
            {`Nhắc ${pending.length} học sinh chưa nộp`}
          </ErgButton>
        </Box>
      ) : null}
    </Box>
  );
}

function Stat({ label, tone, value }: { label: string; tone?: string; value: number | string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography color="text.secondary" noWrap variant="caption" component="p">{label}</Typography>
      <Typography color={tone} sx={{ fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold" }} variant="body1">{value}</Typography>
    </Box>
  );
}
