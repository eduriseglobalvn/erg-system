import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Step from "@mui/material/Step";
import StepButton from "@mui/material/StepButton";
import Stepper from "@mui/material/Stepper";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { SchoolAcademicYearStep } from "@/features/lcms/school-management/components/setup/school-academic-year-step";
import { SchoolArchiveAction } from "@/features/lcms/school-management/components/school-archive-action";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolCurriculumStep } from "@/features/lcms/school-management/components/setup/school-curriculum-step";
import { SchoolFlowStepIcon } from "@/features/lcms/school-management/components/setup/school-flow-step-icon";
import { SchoolInformationStep, type SchoolStepLeaveGuard } from "@/features/lcms/school-management/components/setup/school-information-step";
import { SchoolReviewStep } from "@/features/lcms/school-management/components/setup/school-review-step";
import { SchoolSetupSummary } from "@/features/lcms/school-management/components/setup/school-setup-summary";
import { SchoolStructureStep } from "@/features/lcms/school-management/components/setup/school-structure-step";
import { SchoolStudentsStep } from "@/features/lcms/school-management/components/setup/school-students-step";
import { schoolTypeMeta, schoolTypeUsesGrades } from "@/features/lcms/school-management/types/school-type-config";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useCallback, useRef } from "react";

const baseStepMeta = [
  { label: "Thông tin & loại hình", helper: "Định danh đơn vị" },
  { label: "Năm học", helper: "Ngày bắt đầu và kết thúc" },
  { label: "Cơ cấu đào tạo", helper: "Khối và lớp trong một bước" },
  { label: "Danh sách người học", helper: "Nhập dữ liệu hàng loạt" },
  { label: "Môn học & ghi danh", helper: "Chương trình đào tạo" },
  { label: "Rà soát & hoàn tất", helper: "Kiểm tra sẵn sàng" },
];

export default function SchoolDetailFlowScreen() {
  const { selectedSchool } = useSchoolManagementContext();
  const location = useLocation();
  const navigate = useNavigate();
  const leaveGuard = useRef<SchoolStepLeaveGuard | null>(null);
  const setLeaveGuard = useCallback((guard: SchoolStepLeaveGuard | null) => { leaveGuard.current = guard; }, []);
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down("md"));
  const stepParam = new URLSearchParams(location.searchStr).get("step");
  const parsedStep = Number(stepParam ?? 0);
  const activeStep = Number.isInteger(parsedStep) && parsedStep >= 0 && parsedStep < baseStepMeta.length ? parsedStep : 0;
  if (!selectedSchool) {
    return (
      <SchoolPageShell
        action={<Button onClick={() => void navigate({ href: adminPath("/schools/list") })} startIcon={<ArrowBackRoundedIcon />} variant="outlined">Danh sách trường</Button>}
        description="Đang tải dữ liệu trường học..."
        title="Thiết lập trường"
      >
        <Paper variant="outlined" sx={{ display: "grid", gap: 2, p: 3 }}>
          <Skeleton height={40} variant="rounded" width="40%" />
          <Skeleton height={240} variant="rounded" />
        </Paper>
      </SchoolPageShell>
    );
  }

  const usesGrades = schoolTypeUsesGrades(selectedSchool.schoolType);
  const labels = schoolTypeMeta[selectedSchool.schoolType];
  const stepMeta = baseStepMeta.map((step, index) => index === 3 ? { ...step, label: `Danh sách ${labels.learnerLabel.toLowerCase()}` } : index === 4 ? { ...step, label: `${labels.subjectLabel} & ghi danh` } : step);
  const structureReady = selectedSchool.classes.length > 0 && (!usesGrades || selectedSchool.classes.every((classroom) => selectedSchool.grades.includes(classroom.grade)));
  const hasCurrentYear = (selectedSchool.academicYears ?? []).some((year) => year.status.toUpperCase() === "CURRENT");
  const completion = [Boolean(selectedSchool.name && selectedSchool.id), hasCurrentYear, structureReady, (selectedSchool.studentCount ?? 0) > 0, selectedSchool.subjects.length > 0, structureReady && (selectedSchool.studentCount ?? 0) > 0 && selectedSchool.subjects.length > 0];
  const completedCount = completion.filter(Boolean).length;
  const stepCount = completion.length;
  // A fully set-up school opens on a read-only summary; the wizard opens from "Sửa thiết lập", from a step link, or while setup is unfinished.
  const overview = completedCount === stepCount && stepParam === null;
  const summaries = [
    [labels.label, selectedSchool.address || selectedSchool.district].filter(Boolean).join(" · "),
    `Năm học ${selectedSchool.academicYear}`,
    `${usesGrades ? `${selectedSchool.grades.length} khối · ` : ""}${selectedSchool.classes.length} ${labels.classLabel.toLowerCase()}`,
    `${selectedSchool.studentCount ?? 0} ${labels.learnerLabel.toLowerCase()}`,
    `${selectedSchool.subjects.length} ${labels.subjectLabel.toLowerCase()}`,
    "Đủ dữ liệu để vận hành",
  ];
  const content = [<SchoolInformationStep key="information" onLeaveGuard={setLeaveGuard} />, <SchoolAcademicYearStep key="academic-year" />, <SchoolStructureStep key="structure" />, <SchoolStudentsStep key="students" />, <SchoolCurriculumStep key="curriculum" />, <SchoolReviewStep key="review" />][activeStep];

  function goStep(step: number) {
    if (step === activeStep) return;
    const guard = leaveGuard.current;
    if (guard) guard(() => openStep(step));
    else openStep(step);
  }

  /** Back to the summary: the same page without a step, through the step's unsaved-changes guard. */
  function goOverview() {
    const open = () => void navigate({ href: `${adminPath("/schools/detail")}?schoolId=${encodeURIComponent(selectedSchool!.id)}` });
    const guard = leaveGuard.current;
    if (guard) guard(open);
    else open();
  }

  function openStep(step: number) {
    const search = new URLSearchParams(location.searchStr);
    search.set("schoolId", selectedSchool!.id);
    search.set("step", String(step));
    void navigate({ href: `${adminPath("/schools/detail")}?${search.toString()}` });
  }

  return <SchoolPageShell
      action={<Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}><SchoolArchiveAction /><Button onClick={() => void navigate({ href: adminPath("/schools/list") })} startIcon={<ArrowBackRoundedIcon />} variant="outlined">Danh sách trường</Button></Box>}
    title={selectedSchool.name}
  >
    <Paper variant="outlined" sx={{ alignItems: { xs: "flex-start", sm: "center" }, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1.5, justifyContent: "space-between", mb: 2, px: 2, py: 1.25 }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 600 }}>{overview ? "Tổng quan thiết lập" : "Thiết lập trường"}</Typography>
        <Chip color="primary" label={schoolTypeMeta[selectedSchool.schoolType].shortLabel} size="small" variant="outlined" />
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minWidth: { xs: "100%", sm: 260 } }}>
        <Typography color="text.secondary" sx={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>Tiến độ thiết lập: {completedCount}/{stepCount}</Typography>
        <LinearProgress color={completedCount === stepCount ? "success" : "primary"} sx={{ flex: 1, height: 6, borderRadius: 3 }} value={(completedCount / stepCount) * 100} variant="determinate" />
        {overview ? <Button onClick={() => openStep(0)} sx={{ flexShrink: 0 }} variant="contained">Sửa thiết lập</Button> : null}
        {!overview && completedCount === stepCount ? <Button onClick={() => goOverview()} sx={{ flexShrink: 0 }} variant="text">Xem tổng quan</Button> : null}
      </Box>
    </Paper>

    {overview ? (
      <SchoolSetupSummary onEdit={openStep} steps={stepMeta.map((step, index) => ({ label: step.label, summary: summaries[index] }))} />
    ) : (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "244px minmax(0, 1fr)" } }}>
      <Paper variant="outlined" sx={{ alignSelf: "start", p: { xs: 0.75, md: 1 }, position: { md: "sticky" }, top: { md: 142 } }}>
        <Stepper
          activeStep={activeStep}
          nonLinear
          orientation={compact ? "horizontal" : "vertical"}
          sx={{
            overflowX: { xs: "auto", md: "visible" },
            "& .MuiStep-root": { minWidth: { xs: 174, md: 0 }, p: 0 },
            "& .MuiStepConnector-root.MuiStepConnector-vertical": { ml: "11px" },
            "& .MuiStepConnector-lineVertical": { minHeight: 8 },
            "& .MuiStepLabel-iconContainer": { pr: 1 },
            "& .MuiStepLabel-labelContainer": { minWidth: 0 },
          }}
        >
          {stepMeta.map((step, index) => {
            const selected = index === activeStep;

            return (
              <Step completed={completion[index]} key={step.label}>
                <StepButton
                  aria-current={selected ? "step" : undefined}
                  icon={<SchoolFlowStepIcon active={selected} completed={completion[index]} stepNumber={index + 1} />}
                  onClick={() => goStep(index)}
                  sx={{
                    bgcolor: selected ? "primary.50" : "transparent",
                    border: "1px solid",
                    borderColor: selected ? "primary.200" : "transparent",
                    borderRadius: 1.5,
                    justifyContent: "flex-start",
                    minHeight: 42,
                    px: 1,
                    py: 0.625,
                    "&:hover": { bgcolor: selected ? "primary.100" : "action.hover" },
                  }}
                >
                  <Box sx={{ alignItems: "center", display: "flex", gap: 0.75, justifyContent: "space-between", minWidth: 0, width: "100%" }}>
                    <Typography
                      noWrap
                      sx={{ color: selected ? "primary.main" : "text.primary", fontSize: 13, fontWeight: selected ? 850 : 700 }}
                    >
                      {step.label}
                    </Typography>
                    {selected ? (
                      <Chip
                        color="primary"
                        label="Đang chọn"
                        size="small"
                        sx={{ flexShrink: 0, fontSize: 10, fontWeight: 600, height: 20, "& .MuiChip-label": { px: 0.75 } }}
                      />
                    ) : null}
                  </Box>
                </StepButton>
              </Step>
            );
          })}
        </Stepper>
      </Paper>

      <Box sx={{ minWidth: 0 }}>
        {content}
        <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between", mt: 2 }}>
          <Button variant="text" disabled={activeStep === 0} onClick={() => goStep(activeStep - 1)} startIcon={<ArrowBackRoundedIcon />}>Quay lại</Button>
          {activeStep < stepMeta.length - 1 ? <Button onClick={() => goStep(activeStep + 1)} endIcon={<ArrowForwardRoundedIcon />} variant="contained">Tiếp theo: {stepMeta[activeStep + 1].label}</Button> : <Button color="success" disabled={!completion[stepCount - 1]} onClick={() => void navigate({ href: adminPath("/schools/list") })} startIcon={<CheckCircleRoundedIcon />} variant="contained">Hoàn tất thiết lập</Button>}
        </Box>
      </Box>
    </Box>
    )}
  </SchoolPageShell>;
}
