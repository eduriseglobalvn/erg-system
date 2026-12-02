import { SchoolAcademicYearPanel } from "@/features/lcms/school-management/components/school-academic-year-panel";
import { SchoolStepSurface } from "@/features/lcms/school-management/components/setup/school-step-surface";

/** Saved on its own, not with step 1: the school update API does not carry the year. The backend has no terms (học kỳ) yet, only years. */
export function SchoolAcademicYearStep() {
  return (
    <SchoolStepSurface description="Ngày bắt đầu và kết thúc năm học hiện hành; sang năm học mới khi kết thúc năm." eyebrow="Bước 2" title="Năm học">
      <SchoolAcademicYearPanel />
    </SchoolStepSurface>
  );
}
