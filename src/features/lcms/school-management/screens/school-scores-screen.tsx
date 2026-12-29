import { useLocation } from "@tanstack/react-router";
import { useState } from "react";

import { type ClassScope, SchoolClassScope } from "@/features/lcms/school-management/components/school-class-scope";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { ClassScoreBoard } from "@/features/lms/components/score/class-score-board";

/** Read-only scores of one class of the selected school: what the class teacher sees, without the hand-entered sheet. */
export default function SchoolScoresScreen() {
  const { selectedSchool } = useSchoolManagementContext();
  // "?classId=…" (a class row of "Giám sát đào tạo") opens that class.
  const linkedClassId = useLocation({ select: (location) => new URLSearchParams(location.searchStr).get("classId") });
  const [scope, setScope] = useState<ClassScope | null>(null);
  if (!selectedSchool) return null;
  const { classes } = selectedSchool;
  // The first class opens by default, so the page is never an empty prompt; also after the school changes.
  const selected = (scope && classes.find((item) => item.name === scope.className && item.grade === scope.grade))
    ?? classes.find((item) => item.id === linkedClassId) ?? classes[0];
  return (
    <SchoolPageShell section="/schools/scores" title="Bảng điểm lớp">
      <SchoolClassScope classOnly onChange={setScope} school={selectedSchool} value={{ className: selected?.name ?? "", grade: selected?.grade ?? "" }} />
      <ClassScoreBoard classId={selected?.id} />
    </SchoolPageShell>
  );
}
