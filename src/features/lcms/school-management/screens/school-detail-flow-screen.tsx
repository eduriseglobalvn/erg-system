import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useCallback, useRef } from "react";
import { SchoolArchiveAction } from "@/features/lcms/school-management/components/school-archive-action";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { SchoolAcademicYearStep } from "@/features/lcms/school-management/components/setup/school-academic-year-step";
import { SchoolCurriculumStep } from "@/features/lcms/school-management/components/setup/school-curriculum-step";
import { SchoolInformationStep, type SchoolStepLeaveGuard } from "@/features/lcms/school-management/components/setup/school-information-step";
import { SCHOOL_SETUP_OVERVIEW, schoolSetupSections } from "@/features/lcms/school-management/components/setup/school-setup-sections";
import { SchoolSetupSummary } from "@/features/lcms/school-management/components/setup/school-setup-summary";
import { SchoolSetupTabs } from "@/features/lcms/school-management/components/setup/school-setup-tabs";
import { SchoolStructureStep } from "@/features/lcms/school-management/components/setup/school-structure-step";
import { SchoolStudentsStep } from "@/features/lcms/school-management/components/setup/school-students-step";
import { adminPath } from "@/platform/workspaces/workspace-paths";

type SetupView = number | typeof SCHOOL_SETUP_OVERVIEW;

export default function SchoolDetailFlowScreen() {
  const { selectedSchool } = useSchoolManagementContext();
  const location = useLocation();
  const navigate = useNavigate();
  const leaveGuard = useRef<SchoolStepLeaveGuard | null>(null);
  const setLeaveGuard = useCallback((guard: SchoolStepLeaveGuard | null) => { leaveGuard.current = guard; }, []);
  const backToList = <Button onClick={() => void navigate({ href: adminPath("/schools/list") })} startIcon={<ArrowBackRoundedIcon />} variant="outlined">Danh sách trường</Button>;

  if (!selectedSchool) {
    return (
      <SchoolPageShell action={backToList} description="Đang tải dữ liệu trường học..." title="Thiết lập trường">
        <Paper variant="outlined" sx={{ display: "grid", gap: 2, p: 3 }}>
          <Skeleton height={40} variant="rounded" width="40%" />
          <Skeleton height={240} variant="rounded" />
        </Paper>
      </SchoolPageShell>
    );
  }

  const sections = schoolSetupSections(selectedSchool);
  const nextMissing = sections.find((section) => !section.done);
  const stepParam = new URLSearchParams(location.searchStr).get("step");
  const parsedStep = stepParam === null || stepParam === "" ? Number.NaN : Number(stepParam);
  // A named section opens that section. With none named, a school still being set up opens on the first section
  // that lacks data, and a finished one on its overview.
  const view: SetupView = sections.some((section) => section.step === parsedStep)
    ? parsedStep
    : stepParam === null && nextMissing ? nextMissing.step : SCHOOL_SETUP_OVERVIEW;
  const content = view === SCHOOL_SETUP_OVERVIEW ? null : [
    <SchoolInformationStep key="information" onLeaveGuard={setLeaveGuard} />,
    <SchoolAcademicYearStep key="academic-year" />,
    <SchoolStructureStep key="structure" />,
    <SchoolStudentsStep key="students" />,
    <SchoolCurriculumStep key="curriculum" />,
  ][view];
  // While the school is being set up, the screen offers the next section that still lacks data.
  const following = view === SCHOOL_SETUP_OVERVIEW ? undefined : sections.find((section) => !section.done && section.step > view);

  /** Opens a section or the overview, through the unsaved-changes guard of the section being left. */
  function open(next: SetupView) {
    if (next === view) return;
    const go = () => {
      const search = new URLSearchParams(location.searchStr);
      search.set("schoolId", selectedSchool!.id);
      search.set("step", String(next));
      void navigate({ href: `${adminPath("/schools/detail")}?${search.toString()}` });
    };
    const guard = leaveGuard.current;
    if (guard) guard(go);
    else go();
  }

  return (
    <SchoolPageShell action={<><SchoolArchiveAction />{backToList}</>} title="Thiết lập trường">
      <SchoolSetupTabs onChange={open} sections={sections} value={view} />
      {view === SCHOOL_SETUP_OVERVIEW ? <SchoolSetupSummary onOpen={open} sections={sections} /> : (
        <Box sx={{ minWidth: 0 }}>
          {content}
          {following ? (
            <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
              <Button endIcon={<ArrowForwardRoundedIcon />} onClick={() => open(following.step)} variant="outlined">Tiếp theo: {following.label}</Button>
            </Box>
          ) : null}
        </Box>
      )}
    </SchoolPageShell>
  );
}
