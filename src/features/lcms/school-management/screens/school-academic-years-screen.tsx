import { SchoolAcademicYearPanel } from "@/features/lcms/school-management/components/school-academic-year-panel";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";

/** Old link target; the year is set up in step 1 of the school setup, this shows the same panel. */
export default function SchoolAcademicYearsScreen() {
  return <SchoolPageShell title="Năm học & học kỳ" description="Năm học của trường đang chọn."><SchoolAcademicYearPanel /></SchoolPageShell>;
}
