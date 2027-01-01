import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import FileUploadRoundedIcon from "@mui/icons-material/FileUploadRounded";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useCallback, useRef } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { SchoolAssetsCard } from "@/features/ams/schools/school-assets-card";
import { useAdminShellModel } from "@/features/lcms/admin-shell-context";
import { SchoolArchiveAction } from "@/features/lcms/school-management/components/school-archive-action";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPage } from "@/features/lcms/school-management/components/school-page";
import { classCoverage } from "@/features/lcms/school-management/components/setup/school-class-coverage";
import { SchoolCurriculumStep } from "@/features/lcms/school-management/components/setup/school-curriculum-step";
import { SchoolInformationStep, type SchoolStepLeaveGuard } from "@/features/lcms/school-management/components/setup/school-information-step";
import { schoolSetupOverview } from "@/features/lcms/school-management/components/setup/school-setup-facts";
import { SchoolSetupOverview } from "@/features/lcms/school-management/components/setup/school-setup-overview";
import { SCHOOL_SETUP_OVERVIEW, SCHOOL_TEACHERS_STEP, schoolSetupSections } from "@/features/lcms/school-management/components/setup/school-setup-sections";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { type SchoolSetupTab, SchoolSetupTabs, type SchoolSetupView } from "@/features/lcms/school-management/components/setup/school-setup-tabs";
import { SchoolStructureStep } from "@/features/lcms/school-management/components/setup/school-structure-step";
import { SchoolStudentsStep, studentsStepStatus } from "@/features/lcms/school-management/components/setup/school-students-step";
import { SchoolTeachersStep } from "@/features/lcms/school-management/components/setup/school-teachers-step";
import { useSchoolSetupDialogs } from "@/features/lcms/school-management/components/setup/use-school-setup-dialogs";
import { SchoolAcademicYearPanel } from "@/features/lcms/school-management/components/school-academic-year-panel";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import { useSchoolClassTeachers } from "@/features/lcms/school-management/hooks/use-school-class-teachers";
import { useSchoolStudents } from "@/features/lcms/school-management/hooks/use-school-students";
import { useStudentAccountsDownload } from "@/features/lcms/school-management/hooks/use-student-accounts-download";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { adminPath } from "@/platform/workspaces/workspace-paths";

const WAITING = { status: "withdrawal" } as const;
const CURRICULUM_STEP = 4;

export default function SchoolDetailFlowScreen() {
  const { schools, selectedSchool: school } = useSchoolManagementContext();
  const { canAccess } = useAdminShellModel();
  const actions = useSchoolActions();
  const location = useLocation();
  const navigate = useNavigate();
  const leaveGuard = useRef<SchoolStepLeaveGuard | null>(null);
  const setLeaveGuard = useCallback((guard: SchoolStepLeaveGuard | null) => { leaveGuard.current = guard; }, []);
  const { dialogs, openDialog } = useSchoolSetupDialogs(() => open(3));
  const { downloadAccounts, exporting } = useStudentAccountsDownload(school?.id);
  const canManage = Boolean(school?.permissions?.canManageClasses);
  // The subject tab reads the curriculum; a role without it (a partner school's principal) would only get an error there.
  const readsCurriculum = useMyAccess().mayRead("curriculum.read", "curriculum.manage", "content.resource.read", "content.manage", "lms.resource.read");
  const assignments = useSchoolClassTeachers(school?.id, canManage).query.data?.assignments;
  const waiting = useSchoolStudents(school?.id, WAITING, 0, 1).data?.totalItems ?? 0;

  const back = <ErgButton onClick={() => leave(() => void navigate({ href: adminPath("/schools/list") }))} size="small" startIcon={<ArrowBackRoundedIcon />} sx={{ alignSelf: "flex-start", mb: -1, ml: -1 }} variant="text">Danh sách trường</ErgButton>;
  if (!school) return <SchoolPage back={back} title="Trường học"><Box aria-label="Đang tải dữ liệu trường" role="status" sx={{ display: "grid", gap: 2 }}><Skeleton height={44} variant="rounded" /><Skeleton height={104} variant="rounded" /><Skeleton height={320} variant="rounded" /></Box></SchoolPage>;

  const meta = schoolTypeMeta[school.schoolType];
  const archived = school.status === "archived";
  const sections = schoolSetupSections(school);
  // Without the right to manage classes the assignments are not readable, so there is nothing to say about teachers.
  const coverage = assignments ? classCoverage(school.classes, assignments) : null;
  const tabs: SchoolSetupTab[] = [{ label: "Tổng quan", view: SCHOOL_SETUP_OVERVIEW }, ...sections.filter((section) => section.step !== CURRICULUM_STEP || readsCurriculum).map(({ count, label, step }) => ({ count, label, view: step }))];
  if (canManage) tabs.splice(3, 0, { count: coverage?.teachers.length, label: "Giáo viên", view: SCHOOL_TEACHERS_STEP });
  const params = new URLSearchParams(location.searchStr);
  const step = Number(params.get("step") || Number.NaN);
  const status = studentsStepStatus(params.get("status"));
  const view: SchoolSetupView = tabs.some((tab) => tab.view === step) ? step : SCHOOL_SETUP_OVERVIEW;

  /** Runs `go` through the unsaved-changes guard of the section on screen. */
  function leave(go: () => void) {
    if (leaveGuard.current) leaveGuard.current(go);
    else go();
  }

  function open(next: SchoolSetupView, withStatus?: string) {
    if (next === view && !withStatus) return;
    leave(() => {
      const search = new URLSearchParams(location.searchStr);
      search.set("schoolId", school!.id);
      search.set("step", String(next));
      if (withStatus) search.set("status", withStatus);
      else search.delete("status");
      void navigate({ href: `${adminPath("/schools/detail")}?${search.toString()}` });
    });
  }

  function openScreen(path: string, extra = "") {
    leave(() => void navigate({ href: `${adminPath(path)}?schoolId=${encodeURIComponent(school!.id)}${extra}` }));
  }

  const overview = schoolSetupOverview({
    actions,
    coverage,
    listed: schools.find((item) => item.id === school.id),
    open,
    openDialog,
    openSchedule: actions.canEditSchedule && canAccess(adminPath("/calendar")) ? () => leave(() => void navigate({ href: adminPath("/calendar") })) : undefined,
    school,
    sections,
    waiting,
  });
  const openScores = (classId: string) => openScreen("/schools/scores", `&classId=${encodeURIComponent(classId)}`);
  const content: Record<string, ReactNode> = {
    0: <><SchoolInformationStep onLeaveGuard={setLeaveGuard} />{archived ? null : <Box><SchoolArchiveAction /></Box>}</>,
    1: <SchoolAcademicYearPanel />,
    2: <SchoolStructureStep onOpenScores={openScores} openDialog={openDialog} teachers={coverage?.teachers ?? []} />,
    3: <SchoolStudentsStep initialStatus={status} key={status} />,
    4: <SchoolCurriculumStep />,
    [SCHOOL_TEACHERS_STEP]: coverage ? <SchoolTeachersStep openDialog={openDialog} {...coverage} /> : <Skeleton height={320} variant="rounded" />,
    [SCHOOL_SETUP_OVERVIEW]: <><SchoolSetupOverview {...overview} /><SchoolAssetsCard schoolId={school.id} /></>,
  };

  return (
    <SchoolPage
      actions={archived ? <SchoolArchiveAction /> : (
        <>
          {canAccess(adminPath("/schools/reports")) ? <ErgButton onClick={() => openScreen("/schools/reports")} variant="outlined">Xem giám sát</ErgButton> : null}
          {actions.canManageStudents ? <ErgButton disabled={!school.studentCount} loading={exporting} onClick={() => void downloadAccounts()} startIcon={<FileDownloadRoundedIcon />} variant="outlined">Tải tài khoản</ErgButton> : null}
          {actions.canManageStudents ? <ErgButton disabled={!school.classes.length} onClick={() => openDialog({ kind: "students" })} startIcon={<FileUploadRoundedIcon />} variant="outlined">Nhập {meta.learnerLabel.toLowerCase()}</ErgButton> : null}
          {actions.canManageClasses ? <ErgButton onClick={() => openDialog({ kind: "classes" })} startIcon={<AddRoundedIcon />} variant="contained">Thêm lớp</ErgButton> : null}
        </>
      )}
      back={back}
      facts={overview.line}
      nav={<SchoolSetupTabs onChange={open} tabs={tabs} value={view} />}
      title={school.name}
    >
      {content[view]}
      {dialogs}
    </SchoolPage>
  );
}
