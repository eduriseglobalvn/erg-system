import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import AssignmentOutlined from "@mui/icons-material/AssignmentOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgTabCount, ergChipTabsSx, ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { foldSearchText } from "@/domain/formatters/search-text";
import { useOfficeWorkQuery, type OfficeWork } from "@/features/elearning/student-dashboard/api/office-work-api";
import { OverdueList, OverdueNotice, StreakNote } from "@/features/elearning/student-dashboard/components/student-assignment-overdue";
import { SubmittedList, SubmittedSummary } from "@/features/elearning/student-dashboard/components/student-assignment-submitted";
import { KindSection } from "@/features/elearning/student-dashboard/components/student-assignment-section";
import { StudentOfficeWork } from "@/features/elearning/student-dashboard/components/student-office-work";
import { TodoBoard } from "@/features/elearning/student-dashboard/components/student-assignment-todo";
import { StudentNewYearListSlot } from "@/features/elearning/student-dashboard/components/student-new-year-slot";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { groupTodo, isHandedIn, ofKind, opensLabel, pickFocus, todoHeadline } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { officeTab } from "@/features/elearning/student-dashboard/utils/office-work";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { useServerNow } from "@/lib/server-clock";

export type AssignmentFilter = "todo" | "submitted" | "overdue";

const TABS: { key: AssignmentFilter; label: string; empty: string }[] = [
  { key: "todo", label: "Cần làm", empty: "Bạn đã làm xong mọi bài được giao." },
  { key: "submitted", label: "Đã nộp", empty: "Bạn chưa nộp bài nào." },
  { key: "overdue", label: "Quá hạn", empty: "Không có bài nào quá hạn." },
];
const ALL_SUBJECTS = "";
/** Kiểm tra always comes first. */
const KINDS = ["TEST", "PRACTICE"] as const;
const SUBMITTED_SUBTITLE = "Điểm của từng bài là lần nộp gần nhất. Bấm “Xem bài làm” để xem từng câu đúng, sai.";

export function filterAssignments(assignments: StudentDashboardAssignment[], filter: AssignmentFilter) {
  if (filter === "submitted") return assignments.filter(isHandedIn);
  if (filter === "overdue") return assignments.filter((a) => a.status === "overdue");
  // Submitted practice can be redone freely (best score counts), so it stays in "Cần làm" after the unstarted work.
  return [...assignments.filter((a) => a.status === "not_started" || a.status === "in_progress"), ...assignments.filter(isRedoablePractice)];
}

/** Work still owed. The "Cần làm" badges count this, not the handed-in practice kept in the list for redoing. */
export const owedCount = (assignments: StudentDashboardAssignment[]) => assignments.filter((a) => a.status === "not_started" || a.status === "in_progress").length;

function isRedoablePractice(a: StudentDashboardAssignment) {
  return a.status === "submitted" && a.kind !== "TEST" && !a.closed;
}

function SearchBox({ placeholder, value, onChange, mobile, hint }: { placeholder: string; value: string; onChange: (value: string) => void; mobile: boolean; hint: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); ref.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Box sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, display: "flex", gap: 1, height: 40, px: 1.75, width: mobile ? "100%" : 280 }}>
      <SearchRoundedIcon sx={{ color: "text.secondary", fontSize: t.size.iconMd }} />
      <InputBase fullWidth inputProps={{ "aria-label": placeholder }} inputRef={ref} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} sx={{ typography: "body2" }} value={value} />
      {mobile || !hint ? null : <Box component="kbd" sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.xs}px`, color: "text.secondary", px: 0.875, typography: "caption", whiteSpace: "nowrap" }}>Ctrl K</Box>}
    </Box>
  );
}

/** Bài tập (canvas H10/H09/H11 web, H02c/H02b/H02d mobile): status tabs, subject chips, then Kiểm tra and Luyện tập as two sections. */
export function AssignmentsView({ assignments, copy, failed = false, hasMore = false, initialFilter = "todo", loading = false, loadingMore = false, mobile = false, officePortal = "elearning", officeWork = [], onAskTeacher, onLoadMore, onOpenAssignment }: {
  assignments: StudentDashboardAssignment[];
  copy: DashboardCopy;
  /** The list could not be loaded or refreshed. */
  failed?: boolean;
  /** The backend holds more assignments than this list (it sends 50 at a time, oldest due first). */
  hasMore?: boolean;
  /** The first page is still on its way: no list and no "nothing here" yet. */
  loading?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  initialFilter?: AssignmentFilter;
  mobile?: boolean;
  /** Practical exams done in the ERG Exam app, with the session that asks for the app's sign-in code. */
  officeWork?: OfficeWork[];
  officePortal?: "elearning" | "lms";
  onAskTeacher?: () => void;
  onOpenAssignment: (assignmentId: string) => void;
}) {
  const [filter, setFilter] = useState<AssignmentFilter>(initialFilter);
  const [subject, setSubject] = useState(ALL_SUBJECTS);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const now = useServerNow();
  const lists = useMemo(() => ({ todo: filterAssignments(assignments, "todo"), submitted: filterAssignments(assignments, "submitted"), overdue: filterAssignments(assignments, "overdue") }), [assignments]);
  const subjects = useMemo(() => [...new Set(assignments.map((a) => a.subjectLabel).filter((s): s is string => Boolean(s)))], [assignments]);
  const activeSubject = subjects.includes(subject) ? subject : ALL_SUBJECTS;
  const needle = foldSearchText(query);
  const list = lists[filter].filter((a) => (!activeSubject || a.subjectLabel === activeSubject) && (!needle || foldSearchText(`${a.title} ${a.subjectLabel ?? ""}`).includes(needle)));
  const office = officeWork.filter((work) => officeTab(work, now) === filter);
  const focus = filter === "todo" ? pickFocus(list, now) : undefined;
  // Without a card the first assignment that can be started carries the page's contained button.
  const containedId = focus ? undefined : groupTodo(list, now).flatMap((group) => group.items).find((a) => a.quizId && !opensLabel(a, now))?.id;
  const subtitle = filter === "submitted" ? SUBMITTED_SUBTITLE : todoHeadline(lists.todo, now);
  const search = <SearchBox hint={filter !== "submitted"} mobile={mobile} onChange={setQuery} placeholder={filter === "submitted" ? "Tìm bài đã nộp" : "Tìm bài tập"} value={query} />;
  return (
    <Stack spacing={mobile ? 1.5 : 2.25} sx={{ width: "100%" }}>
      <Box sx={{ alignItems: mobile ? "center" : "flex-end", display: "flex", gap: 2, justifyContent: "space-between" }}>
        <Box>
          <Typography component="h1" sx={mobile ? undefined : t.type.pageTitle} variant="h1">{copy.assignmentsTitle}</Typography>
          {mobile ? null : <Typography color="textSecondary" sx={{ ...t.type.pageLead, mt: 0.5 }}>{subtitle}</Typography>}
        </Box>
        {mobile ? (
          <IconButton aria-label="Tìm bài tập" onClick={() => setSearchOpen((open) => !open)} sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", height: t.size.controlLg, width: t.size.controlLg }}>
            <SearchRoundedIcon />
          </IconButton>
        ) : search}
      </Box>
      {mobile && searchOpen ? search : null}
      {failed ? null : <StudentNewYearListSlot done={lists.submitted.length} more={hasMore} phone={mobile} total={assignments.length} />}
      <Box sx={{ alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between" }}>
        <Tabs aria-label="Lọc bài tập" sx={{ ...ergSegmentedTabsSx, flexShrink: 0, width: mobile ? "100%" : filter === "submitted" ? 520 : 480 }} value={filter} variant="fullWidth" onChange={(_, value: AssignmentFilter) => setFilter(value)}>
          {TABS.map((tab) => (
            <Tab key={tab.key} icon={<ErgTabCount count={(tab.key === "todo" ? owedCount(assignments) : lists[tab.key].length) + officeWork.filter((work) => officeTab(work, now) === tab.key).length} tone={tab.key === "overdue" ? "error" : "info"} />} iconPosition="end" label={tab.label} value={tab.key} />
          ))}
        </Tabs>
        {!mobile && filter !== "submitted" && subjects.length > 1 ? (
          <Tabs aria-label="Lọc theo môn" scrollButtons={false} sx={ergChipTabsSx} value={activeSubject} variant="scrollable" onChange={(_, value: string) => setSubject(value)}>
            <Tab label="Tất cả" value={ALL_SUBJECTS} />
            {subjects.map((label) => <Tab key={label} label={label} value={label} />)}
          </Tabs>
        ) : null}
      </Box>
      {filter === "submitted" ? <SubmittedSummary items={list} mobile={mobile} /> : null}
      {filter === "overdue" && list.length ? <OverdueNotice count={list.length} mobile={mobile} /> : null}
      {KINDS.map((kind) => {
        const items = ofKind(list, kind);
        const practical = office.filter((work) => (work.kind === "testing") === (kind === "TEST"));
        if (!items.length && !practical.length) return null;
        return (
          <KindSection count={items.length + practical.length} key={kind} kind={kind} mobile={mobile}>
            {items.length && filter === "todo" ? <TodoBoard containedId={containedId} focusId={focus?.id} items={items} kind={kind} mobile={mobile} now={now} onOpen={onOpenAssignment} /> : null}
            {items.length && filter === "submitted" ? <SubmittedList items={items} mobile={mobile} onOpen={onOpenAssignment} /> : null}
            {items.length && filter === "overdue" ? <OverdueList items={items} mobile={mobile} now={now} onAsk={() => onAskTeacher?.()} onOpen={onOpenAssignment} /> : null}
            <StudentOfficeWork items={practical} now={now} portal={officePortal} />
          </KindSection>
        );
      })}
      {filter === "overdue" && list.length ? <StreakNote mobile={mobile} /> : null}
      {list.length === 0 && lists[filter].length > 0 ? <ErgEmptyState description="Thử từ khoá khác hoặc bỏ lọc môn." icon={<AssignmentOutlined />} title="Không tìm thấy bài phù hợp" /> : null}
      {loading && !assignments.length ? <ErgLoadingSkeleton rows={4} /> : lists[filter].length === 0 && !office.length ? <ErgEmptyState description={filter === "todo" && lists.overdue.length ? `Không còn bài nào đang mở. Bạn còn ${lists.overdue.length} bài quá hạn, xem ở tab «Quá hạn».` : TABS.find((tab) => tab.key === filter)?.empty} icon={<AssignmentOutlined />} title="Chưa có bài trong mục này" /> : null}
      {hasMore && onLoadMore ? <ErgButton loading={loadingMore} onClick={onLoadMore} sx={{ alignSelf: "center" }} variant="outlined">Xem thêm bài</ErgButton> : null}
    </Stack>
  );
}

/** The page with this student's practical Office exams, which come from their own endpoint. */
export function StudentAssignments(props: ComponentProps<typeof AssignmentsView>) {
  const officeWork = useOfficeWorkQuery(props.officePortal ?? "elearning");
  return <AssignmentsView {...props} officeWork={officeWork.data} />;
}
