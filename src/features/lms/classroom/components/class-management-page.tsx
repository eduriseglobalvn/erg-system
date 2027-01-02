import { useMemo, useState } from "react";
import { foldSearchText } from "@/domain/formatters/search-text";
import { StudentPasswordResetFlow, type StudentPasswordResetTarget } from "@/features/lms/student-credentials/student-password-reset-flow";
import { StudentDevices } from "@/features/lms/student-credentials/student-devices";
import { StudentLoginUnlock } from "@/features/lms/student-credentials/student-login-unlock";

import SendIcon from "@mui/icons-material/Send";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme, type SxProps, type Theme } from "@mui/material/styles";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgCard, ErgStatCards } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { useLmsStudentGroupsQuery } from "@/features/lms/api/lms-assignment-command-query";
import { useLmsClassRosters } from "@/features/lms/api/lms-class-rosters-query";
import { mapClassWorkspaceToStudents } from "@/features/lms/api/lms-classroom-api";
import type { ClassroomSnapshot, ClassroomStudent } from "@/domain/school/classroom-types";
import { sortByStudentName } from "@/domain/school/student-name-order";
import { assignmentGroups } from "@/features/lms/components/assign-homework-groups";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { hasApiBase } from "@/lib/api-client";
import { StudentProfileDetailDrawer } from "./student-profile-detail-drawer";
import { ClassRosterList, ClassRosterTable, needsSupport, ROSTER_BANDS, type RosterBand, rosterBandOf } from "./class-roster-parts";
import { StudentWithdrawalReport } from "./student-withdrawal-report";

type ProgressFilter = "all" | "not-started" | "in-progress" | "completed";
type ScopeMode = "class" | "grade" | "group";

type ClassManagementPageProps = {
  classes: ClassroomSnapshot[];
  /** Opens «Giao bài». */
  onAssign?: () => void;
  selectedClass?: ClassroomSnapshot;
  selectedSchoolName: string;
  students: ClassroomStudent[];
};

const progressOptions: Array<{ label: string; value: ProgressFilter }> = [
  { label: "Tất cả tiến độ", value: "all" },
  { label: "Chưa làm bài nào", value: "not-started" },
  { label: "Đang làm", value: "in-progress" },
  { label: "Đã nộp", value: "completed" },
];
const STAGE_OF = { "not-started": "Chưa có lượt làm", "in-progress": "Đang làm", completed: "Đã nộp" } as const;
const scopeModeOptions: Array<{ label: string; value: ScopeMode }> = [
  { label: "Theo lớp", value: "class" },
  { label: "Theo khối", value: "grade" },
  { label: "Theo nhóm", value: "group" },
];

export function resolveClassManagementStudents(
  workspaceStudents: ClassroomStudent[] | undefined,
  fallbackStudents: ClassroomStudent[],
  apiBacked: boolean,
): ClassroomStudent[] {
  if (apiBacked) return workspaceStudents ?? [];
  return workspaceStudents?.length ? workspaceStudents : fallbackStudents;
}

export function ClassManagementPage({ classes, onAssign, selectedClass, selectedSchoolName, students: fallbackStudents }: ClassManagementPageProps) {
  const [scopeMode, setScopeMode] = useState<ScopeMode>("class");
  const [scopeId, setScopeId] = useState(selectedClass?.id ?? classes[0]?.id ?? "");
  const [searchValue, setSearchValue] = useState("");
  const [classificationFilter, setClassificationFilter] = useState<RosterBand | "all">("all");
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>("all");
  const [detailStudentId, setDetailStudentId] = useState<string | null>(null);
  const debouncedSearchValue = useDebouncedValue(searchValue);
  const apiBacked = hasApiBase();
  // Render one layout only: both used to mount (one hidden by CSS), doubling the cost of a whole grade roster.
  const wideLayout = useMediaQuery(useTheme().breakpoints.up("lg"), { noSsr: true });

  const schoolClasses = useMemo(() => classes.filter((classroom) => !selectedClass || classroom.schoolId === selectedClass.schoolId), [classes, selectedClass]);
  const gradeLabels = useMemo(() => Array.from(new Set(schoolClasses.map((classroom) => classroom.gradeLabel))), [schoolClasses]);
  // Real teacher groups when the API is on (the bundled demo groups never match real student ids).
  const studentGroupsQuery = useLmsStudentGroupsQuery(undefined, undefined, { enabled: apiBacked && scopeMode === "group" });
  const scopeGroups = useMemo<Array<{ classId?: string | null; id: string; name: string; studentIds: string[] }>>(
    () => (apiBacked ? studentGroupsQuery.data?.groups ?? [] : assignmentGroups),
    [apiBacked, studentGroupsQuery.data],
  );
  const scopeOptions = useMemo(() => {
    if (scopeMode === "grade") {
      return gradeLabels.map((grade) => ({ label: grade, value: grade }));
    }
    if (scopeMode === "group") {
      return scopeGroups.map((group) => ({ label: group.name, value: group.id }));
    }
    return schoolClasses.map((classroom) => ({ label: classroom.className, value: classroom.id }));
  }, [gradeLabels, schoolClasses, scopeGroups, scopeMode]);
  // Fall back to the header's class (or its grade), never the school's first class: that one may not be the teacher's.
  const defaultScopeId = scopeMode === "class" ? selectedClass?.id : scopeMode === "grade" ? selectedClass?.gradeLabel : undefined;
  const resolvedScopeId = [scopeId, defaultScopeId].find((id) => id && scopeOptions.some((option) => option.value === id)) ?? scopeOptions[0]?.value ?? "";
  // Every class in the current scope, with scores and newest attempts.
  const rosterClasses = useMemo(() => {
    if (scopeMode === "grade") return schoolClasses.filter((classroom) => classroom.gradeLabel === resolvedScopeId);
    if (scopeMode === "class") return schoolClasses.filter((classroom) => classroom.id === resolvedScopeId);
    // shortcut: a group is read from its own class (or the header class); members from other classes are not listed.
    const groupClassId = scopeGroups.find((group) => group.id === resolvedScopeId)?.classId;
    const groupClass = schoolClasses.find((classroom) => classroom.id === groupClassId) ?? selectedClass;
    return groupClass ? [groupClass] : [];
  }, [resolvedScopeId, schoolClasses, scopeGroups, scopeMode, selectedClass]);
  const rosterQueries = useLmsClassRosters(
    useMemo(() => rosterClasses.map((classroom) => classroom.id).filter(Boolean), [rosterClasses]),
    { enabled: apiBacked },
  );
  const rosterLoading = apiBacked && rosterQueries.isLoading;
  const rosterError = apiBacked && rosterQueries.isError;
  const students = useMemo(() => {
    const workspaceStudents = rosterClasses.flatMap((classroom) => {
      const workspace = rosterQueries.data?.get(classroom.id);
      // Stamp the requested class id so scope filters match what the assign page shows.
      return workspace ? mapClassWorkspaceToStudents(workspace, classroom).map((student) => ({ ...student, classId: classroom.id })) : [];
    });
    return sortByStudentName(resolveClassManagementStudents(workspaceStudents, fallbackStudents, apiBacked), (student) => student.name);
  }, [apiBacked, fallbackStudents, rosterClasses, rosterQueries.data]);
  const scopeStudents = useMemo(() => {
    if (scopeMode === "grade") {
      const classIds = new Set(schoolClasses.filter((classroom) => classroom.gradeLabel === resolvedScopeId).map((classroom) => classroom.id));
      return students.filter((student) => classIds.has(student.classId));
    }
    if (scopeMode === "group") {
      const group = scopeGroups.find((item) => item.id === resolvedScopeId);
      const studentIds = new Set(group?.studentIds ?? []);
      return students.filter((student) => studentIds.has(student.id));
    }
    return students.filter((student) => student.classId === resolvedScopeId);
  }, [resolvedScopeId, schoolClasses, scopeGroups, scopeMode, students]);

  const visibleStudents = useMemo(() => {
    const keyword = foldSearchText(debouncedSearchValue);

    return scopeStudents.filter((student) => {
      const matchesKeyword =
        !keyword ||
        foldSearchText(`${student.name} ${student.className} ${student.currentAssignment} ${student.currentStage} ${student.mentorNote}`).includes(keyword);
      const matchesClassification = classificationFilter === "all" || rosterBandOf(student) === classificationFilter;
      const matchesProgress =
        progressFilter === "all" ||
        // The newest attempt, the same figure the list shows (there is no per-student percentage yet).
        student.currentStage === STAGE_OF[progressFilter];

      return matchesKeyword && matchesClassification && matchesProgress;
    });
  }, [classificationFilter, debouncedSearchValue, progressFilter, scopeStudents]);

  const [resetTarget, setResetTarget] = useState<StudentPasswordResetTarget | null>(null);
  const detailStudent = students.find((student) => student.id === detailStudentId) ?? null;
  const scopeLabel = scopeOptions.find((option) => option.value === resolvedScopeId)?.label ?? selectedClass?.className ?? "Lớp học";

  function openStudentDetail(student: ClassroomStudent) {
    setDetailStudentId(student.id);
  }

  const scored = scopeStudents.filter((student) => rosterBandOf(student) !== "none");
  const support = scopeStudents.filter(needsSupport).length;
  const average = scored.length ? Math.round(scored.reduce((sum, student) => sum + student.averageScore, 0) / scored.length) : null;
  const handedIn = scopeStudents.reduce((sum, student) => sum + student.completedAssignments, 0);
  const openReset = (student: ClassroomStudent) => setResetTarget({ classId: student.classId, studentId: student.id, studentName: student.name });

  return (
    <TeacherPageFrame
      actions={onAssign ? <ErgButton onClick={onAssign} startIcon={<SendIcon />} variant="outlined">Giao bài</ErgButton> : null}
      description={[selectedSchoolName, `${scopeStudents.length} em`, support ? `${support} em cần hỗ trợ` : ""].filter(Boolean).join(" · ")}
      title={`Học sinh · ${scopeLabel}`}
    >
      <ErgStatCards
        items={[
          { hint: scopeMode === "class" ? "đang học trong lớp" : "trong phạm vi đang xem", label: "Sĩ số", value: rosterLoading ? null : scopeStudents.length },
          { hint: "tính mỗi bài một lượt", label: "Bài đã nộp", value: rosterLoading ? null : handedIn },
          { hint: `trên thang 100, ${scored.length} em có điểm`, label: "Điểm trung bình", value: average },
          { hint: "điểm TB dưới 60 hoặc tài khoản có vấn đề", label: "Cần hỗ trợ", tone: "danger", value: rosterLoading ? null : support },
        ]}
      />
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.25, justifyContent: "space-between" }}>
        <Tabs aria-label="Lọc xếp loại" onChange={(_, value: RosterBand | "all") => setClassificationFilter(value)} scrollButtons={false} sx={{ ...ergChipTabsSx, maxWidth: "100%" }} value={classificationFilter} variant="scrollable">
          <Tab label={`Tất cả · ${scopeStudents.length}`} value="all" />
          {ROSTER_BANDS.map((band) => <Tab key={band} label={`${band === "none" ? "Chưa có điểm" : `Loại ${band}`} · ${scopeStudents.filter((student) => rosterBandOf(student) === band).length}`} value={band} />)}
        </Tabs>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, width: { md: "auto", xs: "100%" } }}>
          <ErgSearchField
            fullWidth={false}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Tìm học sinh"
            sx={{ width: { md: 220, xs: "100%" } }}
            value={searchValue}
          />
          <FilterSelect
            ariaLabel="Kiểu xem"
            options={scopeModeOptions}
            value={scopeMode}
            onChange={(value) => {
              setScopeMode(value as ScopeMode);
              setScopeId(""); // resolvedScopeId then falls back to the header class/grade
            }}
          />
          <FilterSelect ariaLabel="Phạm vi" options={scopeOptions} sx={{ maxWidth: 240 }} value={resolvedScopeId} onChange={setScopeId} />
          <FilterSelect ariaLabel="Lọc tiến độ" options={progressOptions} value={progressFilter} onChange={(value) => setProgressFilter(value as ProgressFilter)} />
        </Box>
      </Box>

      {rosterError ? (
        <ErgErrorState description="Không tải được danh sách học sinh của lớp. Vui lòng thử lại sau." title="Chưa tải được học sinh" />
      ) : rosterLoading ? (
        <ErgSkeleton height={320} variant="rounded" />
      ) : scopeStudents.length === 0 ? (
        <ErgEmptyState description="Lớp này chưa có học sinh đang học. Thêm học sinh vào lớp hoặc chọn lớp khác." title="Chưa có học sinh trong phạm vi này" />
      ) : visibleStudents.length === 0 ? (
        <ErgEmptyState description="Thử từ khoá khác hoặc chọn Tất cả." title="Không có học sinh phù hợp" />
      ) : (
        <ErgCard flush>
          {wideLayout
            ? <ClassRosterTable onOpen={openStudentDetail} onResetPassword={openReset} showClass={scopeMode !== "class"} students={visibleStudents} />
            : <ClassRosterList onOpen={openStudentDetail} showClass={scopeMode !== "class"} students={visibleStudents} />}
        </ErgCard>
      )}

      {detailStudent ? (
        <StudentProfileDetailDrawer
          accountActions={apiBacked ? (
            <>
              <StudentLoginUnlock classId={detailStudent.classId} portal="lms" studentId={detailStudent.id} />
              <StudentDevices classId={detailStudent.classId} portal="lms" studentId={detailStudent.id} />
            </>
          ) : null}
          enrollmentActions={apiBacked ? <StudentWithdrawalReport student={detailStudent} /> : null}
          onClose={() => setDetailStudentId(null)}
          onResetPassword={() => openReset(detailStudent)}
          student={detailStudent}
        />
      ) : null}
      <StudentPasswordResetFlow onClose={() => setResetTarget(null)} portal="lms" target={resetTarget} />
    </TeacherPageFrame>
  );
}

function FilterSelect({
  ariaLabel,
  onChange,
  options,
  sx,
  value,
}: {
  ariaLabel: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  sx?: SxProps<Theme>;
  value: string;
}) {
  return (
    <ErgSelect
      fullWidth={false}
      size="small"
      options={options}
      slotProps={{ htmlInput: { "aria-label": ariaLabel } }}
      // Phones (BUG-045): two selects per row, never wider than the screen.
      sx={[{ flex: { xs: "1 1 calc(50% - 6px)", sm: "0 0 auto" }, maxWidth: "100%", minWidth: { xs: 0, sm: 150 } }, ...(Array.isArray(sx) ? sx : [sx])]}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
