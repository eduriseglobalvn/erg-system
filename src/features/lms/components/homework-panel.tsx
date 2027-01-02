import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgBar, ergCardSx, ErgIconTile, ErgStatCards } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { foldSearchText } from "@/domain/formatters/search-text";
import { lmsAssignmentReadQueryKeys, useUpdateLmsAssignmentMutation } from "@/features/lms/api/lms-assignment-command-query";
import { loadLmsAssignmentProgressWorkspace } from "@/features/lms/api/lms-assignment-progress-api";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { type AssignmentKind, assignmentKindLabel, assignmentKindOf } from "@/features/lms/components/assignment-kind";
import { dueTime, getRunStatus, hasEnded, opensLater, STATUS_LABEL, STATUS_TONE, type RunStatus } from "@/features/lms/components/run-status";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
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

const ALL = "all";
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

const hasProgress = (run: AssignmentRun) => (run.recipientCount ?? 0) + run.submittedCount + run.inProgressCount > 0;
const byKindThenDue = (left: AssignmentRun, right: AssignmentRun) =>
  Number(assignmentKindOf(right.kind) === "testing") - Number(assignmentKindOf(left.kind) === "testing") || (dueTime(left) || Infinity) - (dueTime(right) || Infinity);

export function HomeworkPanel({ selectedClass, runs, onAssign, onViewProgress }: HomeworkPanelProps) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<AssignmentKind | typeof ALL>(ALL);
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
      (kind === ALL || assignmentKindOf(run.kind) === kind) &&
      (subject === ALL || run.subjectLabel === subject) &&
      (status === ALL || getRunStatus(run) === status),
  );
  const openRuns = filtered.filter((run) => !hasEnded(run)).sort(byKindThenDue);
  const endedRuns = filtered.filter(hasEnded).sort((left, right) => (dueTime(right) || 0) - (dueTime(left) || 0));
  const kindCount = (value: AssignmentKind) => runs.filter((run) => assignmentKindOf(run.kind) === value).length;

  const hasFilter = Boolean(query.trim()) || kind !== ALL || subject !== ALL || status !== ALL;
  return (
    <TeacherPageFrame
      actions={<ErgButton leadingIcon={<AddIcon />} onClick={onAssign} variant="contained">Giao bài</ErgButton>}
      description={selectedClass ? `Lớp ${selectedClass.className}` : undefined}
      title="Bài đã giao"
    >
      <RunStats onReview={() => setStatus("review")} runs={runs} />
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.25, justifyContent: "space-between" }}>
        {/* Kiểm tra first, as on the student's list. */}
        <Tabs aria-label="Loại bài" onChange={(_, value: typeof kind) => setKind(value)} scrollButtons={false} sx={ergChipTabsSx} value={kind} variant="scrollable">
          <Tab label="Tất cả" value={ALL} />
          <Tab label={`Kiểm tra · ${kindCount("testing")}`} value="testing" />
          <Tab label={`Luyện tập · ${kindCount("training")}`} value="training" />
        </Tabs>
        <Box sx={{ display: "grid", flex: { md: "0 1 620px", xs: "1 1 100%" }, gap: 1, gridTemplateColumns: { xs: "1fr 1fr", md: "minmax(0, 1fr) 180px 180px" }, "& > :first-of-type": { gridColumn: { xs: "1 / -1", md: "auto" } } }}>
          <ErgSearchField onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên bài" slotProps={{ htmlInput: { "aria-label": "Tìm theo tên bài" } }} value={query} />
          <ErgSelect onChange={(event) => setSubject(event.target.value)} options={subjectOptions} size="small" slotProps={{ htmlInput: { "aria-label": "Môn học" } }} value={subject} />
          <ErgSelect onChange={(event) => setStatus(event.target.value)} options={statusOptions} size="small" slotProps={{ htmlInput: { "aria-label": "Trạng thái" } }} value={status} />
        </Box>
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
            <RunSection emptyText="Không còn bài nào đang diễn ra." fallbackTarget={selectedClass?.className} onEnd={setEndingRun} onViewProgress={onViewProgress} runs={openRuns} title="Đang diễn ra" />
          ) : null}
          {!hasFilter || endedRuns.length > 0 ? (
            <RunSection emptyText="Chưa có bài nào kết thúc." fallbackTarget={selectedClass?.className} hint="Hết hạn nộp hoặc cả lớp đã làm xong" onViewProgress={onViewProgress} runs={endedRuns} title="Đã kết thúc" />
          ) : null}
        </>
      )}
      {endingRun ? <EndRunDialog onClose={() => setEndingRun(null)} run={endingRun} /> : null}
    </TeacherPageFrame>
  );
}

/** Figures of the class's whole list; the filters below do not change them. */
function RunStats({ onReview, runs }: { onReview: () => void; runs: AssignmentRun[] }) {
  const open = runs.filter((run) => !hasEnded(run));
  const ending = open.filter((run) => dueTime(run) - serverNow() <= DAY_MS).length;
  const counted = open.filter((run) => run.recipientCount);
  const recipients = counted.reduce((sum, run) => sum + (run.recipientCount ?? 0), 0);
  const handedIn = counted.reduce((sum, run) => sum + run.submittedCount, 0);
  const review = runs.reduce((sum, run) => sum + run.needsReviewCount, 0);
  return (
    <ErgStatCards
      items={[
        { hint: ending ? `${ending} bài hết hạn trong 24 giờ` : "Còn hạn nộp", label: "Đang mở", value: open.length },
        { hint: recipients ? `${handedIn} / ${recipients} lượt nộp` : "Các bài đang mở", label: "Đã nộp", value: recipients ? `${Math.round((handedIn / recipients) * 100)}%` : null },
        { hint: review ? "Bấm để xem các bài này" : "Không có bài nào chờ", label: "Lượt chờ chấm", onClick: review ? onReview : undefined, tone: "danger", value: review },
        { hint: "Hết hạn hoặc đã xong", label: "Đã kết thúc", value: runs.length - open.length },
      ]}
    />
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

/** "Còn 6 ngày", "Hết hạn sau 3 giờ": amber within a day. */
function dueChip(run: AssignmentRun): { label: string; tone: "info" | "neutral" | "warning" } {
  if (opensLater(run)) return { label: `Mở ${formatShortDateTimeVi(run.startAt)}`, tone: "info" };
  const left = dueTime(run) - serverNow();
  if (Number.isNaN(left)) return { label: "Không có hạn", tone: "neutral" };
  if (left >= DAY_MS) return { label: `Còn ${Math.floor(left / DAY_MS)} ngày`, tone: "neutral" };
  return { label: left < HOUR_MS ? "Hết hạn trong 1 giờ" : `Hết hạn sau ${Math.floor(left / HOUR_MS)} giờ`, tone: "warning" };
}

type RunSectionProps = {
  emptyText: string;
  fallbackTarget?: string;
  hint?: string;
  onEnd?: (run: AssignmentRun) => void;
  onViewProgress: (runId: string) => void;
  runs: AssignmentRun[];
  title: string;
};

function RunSection({ emptyText, fallbackTarget, hint, onEnd, onViewProgress, runs, title }: RunSectionProps) {
  return (
    <Box aria-label={title} component="section">
      <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, mb: 1, px: 0.5 }}>
        <Typography component="h2" variant="subtitle1">{title}</Typography>
        <Typography color="text.secondary" component="span" sx={{ ...t.type.small, display: { md: "inline", xs: "none" }, flex: 1 }}>{hint}</Typography>
        <Typography color="text.secondary" component="span" sx={{ ...t.type.small, ml: "auto" }}>{runs.length} bài</Typography>
      </Box>
      {runs.length === 0 ? (
        <Typography color="text.secondary" sx={{ ...ergCardSx, p: 2 }} variant="body2">{emptyText}</Typography>
      ) : (
        <Box component="ul" sx={{ ...ergCardSx, listStyle: "none", m: 0, overflow: "hidden", p: 0 }}>
          {runs.map((run) => <RunRow fallbackTarget={fallbackTarget} key={run.id} onEnd={onEnd} onView={() => onViewProgress(run.id)} run={run} />)}
        </Box>
      )}
    </Box>
  );
}

function RunRow({ fallbackTarget, onEnd, onView, run }: { fallbackTarget?: string; onEnd?: (run: AssignmentRun) => void; onView: () => void; run: AssignmentRun }) {
  const status = getRunStatus(run);
  const testing = assignmentKindOf(run.kind) === "testing";
  const due = formatShortDateTimeVi(run.dueAt) || formatShortDateTimeVi(run.dueLabel) || run.dueLabel;
  const chip = status === "open" ? dueChip(run) : status === "review" ? { label: `${run.needsReviewCount} lượt chờ chấm`, tone: "error" as const } : { label: STATUS_LABEL[status], tone: STATUS_TONE[status] };
  const canEnd = onEnd && status === "open" && !opensLater(run);
  return (
    <Box component="li" sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: { md: "nowrap", xs: "wrap" }, px: { md: 2.5, xs: 2 }, py: 1.5, rowGap: 1.25, "& + &": { borderTop: `1px solid ${t.color.divider}` }, "&:hover": { bgcolor: "action.hover" } }}>
      <ButtonBase onClick={onView} sx={{ borderRadius: `${t.radius.control}px`, display: "flex", flex: { md: "1 1 0", xs: "1 1 100%" }, gap: 1.5, justifyContent: "flex-start", minHeight: 44, minWidth: 0, textAlign: "left" }}>
        <ErgIconTile tone={testing ? "error" : "info"}>{testing ? <FactCheckRoundedIcon /> : <MenuBookRoundedIcon />}</ErgIconTile>
        <Box component="span" sx={{ minWidth: 0 }}>
          <Typography component="span" sx={{ display: "block" }} variant="subtitle2">{run.title}</Typography>
          <Typography color="text.secondary" component="span" sx={{ display: "block" }} variant="caption">
            {[assignmentKindLabel(run.kind), run.subjectLabel, run.targetLevel || fallbackTarget || "Cả lớp", due && !/^(Hạn|Chưa)/.test(due) ? `Hạn ${due}` : due].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
      </ButtonBase>
      <Box sx={{ flex: { md: "0 0 190px", xs: "1 1 100%" } }}>
        {hasProgress(run) ? (
          <>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
              <Typography color="text.secondary" component="span" sx={{ fontVariantNumeric: "tabular-nums" }} variant="caption">{run.recipientCount ? `${run.submittedCount} / ${run.recipientCount} đã nộp` : `${run.submittedCount} đã nộp`}</Typography>
              <Typography component="span" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold" }} variant="caption">{Math.round(run.completionRate)}%</Typography>
            </Box>
            <ErgBar color={status === "done" ? t.statusTint.success.dot : undefined} percent={run.completionRate} />
          </>
        ) : <Typography color="text.secondary" component="span" variant="caption">Chưa có ai làm</Typography>}
      </Box>
      <Box sx={{ display: "flex", flex: { md: "0 0 150px", xs: "1 1 auto" } }}><ErgStatusChip dot={false} label={chip.label} tone={chip.tone} /></Box>
      <Box sx={{ display: "flex", flex: "none", gap: 1, justifyContent: "flex-end", minWidth: { md: onEnd ? 196 : 96, xs: 0 } }}>
        {canEnd ? <ErgButton aria-label={`Kết thúc ${run.title}`} color="error" onClick={() => onEnd(run)} size="small" variant="text">Kết thúc</ErgButton> : null}
        <ErgButton aria-label={`${status === "review" ? "Chấm" : "Theo dõi"} ${run.title}`} onClick={onView} size="small" variant="outlined">{status === "review" ? "Chấm bài" : "Theo dõi"}</ErgButton>
      </Box>
    </Box>
  );
}
