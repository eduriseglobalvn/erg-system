import Paper from "@mui/material/Paper";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPage } from "@/features/lcms/school-management/components/school-page";
import { SchoolPanel } from "@/features/lcms/school-management/components/school-ui";
import { SchoolPicker } from "@/features/lcms/school-management/monitoring/school-picker";
import { ClassButtons } from "@/features/lcms/school-management/scores/class-buttons";
import { ClassSummaryCards } from "@/features/lcms/school-management/scores/class-summary-cards";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";
import { ClassScoreBoard } from "@/features/lms/components/score/class-score-board";

/** Read-only scores of one class of the selected school: what the class teacher sees, without the hand-entered sheet. */
export default function SchoolScoresScreen() {
  const { schools, selectedSchool, selectSchool } = useSchoolManagementContext();
  // "?classId=…" (a class row of "Giám sát đào tạo") opens that class.
  const linkedClassId = useLocation({ select: (location) => new URLSearchParams(location.searchStr).get("classId") });
  const [classId, setClassId] = useState<string | null>(null);
  if (!selectedSchool) return null;
  const { classes } = selectedSchool;
  // The first class opens by default, so the page is never an empty prompt; also after the school changes.
  const selected = classes.find((item) => item.id === classId) ?? classes.find((item) => item.id === linkedClassId)
    ?? [...classes].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true }))[0];
  return (
    <SchoolPage
      actions={<SchoolPicker onChange={(next) => { if (next) selectSchool(next); }} schools={schools.filter((school) => isWorkingSchool(school) || school.id === selectedSchool.id)} value={selectedSchool.id} withAll={false} />}
      facts={[selectedSchool.name, selectedSchool.academicYear && `Năm học ${selectedSchool.academicYear}`].filter(Boolean).join(" · ")}
      section="/schools/scores"
      title="Bảng điểm lớp"
    >
      {selected ? (
        <>
          <ClassButtons classes={classes} key={selectedSchool.id} onChange={setClassId} value={selected.id} />
          <ClassSummaryCards classId={selected.id} className={selected.name} />
          <SchoolPanel label="Điểm từng học sinh"><ClassScoreBoard classId={selected.id} /></SchoolPanel>
        </>
      ) : <Paper variant="outlined"><ErgEmptyState description="Thêm lớp trong trang của trường để xem điểm." title="Trường chưa có lớp" /></Paper>}
    </SchoolPage>
  );
}
