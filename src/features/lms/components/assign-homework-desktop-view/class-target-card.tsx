import { useState } from "react";
import RefreshIcon from "@mui/icons-material/Refresh";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { MobileStudentSelectionList, StudentSelectionTable } from "@/features/lms/components/assign-homework-parts";
import { TargetCardShell } from "@/features/lms/components/assign-homework-desktop-view/target-card-layout";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** The class as tiles; the student list opens only to leave someone out. */
export function ClassTargetCard({ model: m }: { model: AssignHomeworkController }) {
  const [picking, setPicking] = useState(false);
  return (
    <>
      <Box aria-label="Lớp" role="radiogroup" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {m.classes.map((classroom) => {
          const on = classroom.id === m.assignmentClass?.id;
          return (
            <ButtonBase
              aria-checked={on}
              key={classroom.id}
              onClick={() => m.handleAssignmentClassChange(classroom.id)}
              role="radio"
              sx={{ bgcolor: on ? t.color.primarySofter : "background.paper", border: `1px solid ${on ? t.color.primary : t.color.border}`, borderRadius: `${t.radius.control}px`, boxShadow: on ? `inset 0 0 0 1px ${t.color.primary}` : "none", gap: 0.75, minHeight: 44, px: 1.75 }}
            >
              <Typography component="span" variant="subtitle2">{classroom.className}</Typography>
              {classroom.studentCount ? <Typography color="text.secondary" component="span" variant="caption">{classroom.studentCount} em</Typography> : null}
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Typography color="text.secondary" variant="body2">{`Đang chọn ${m.selectedStudentIds.size}/${m.students.length} em.`}</Typography>
        <ErgButton aria-expanded={picking} onClick={() => setPicking(!picking)} size="small" sx={{ color: "primary.main" }} variant="text">{picking ? "Ẩn danh sách" : "Chọn từng học sinh"}</ErgButton>
      </Box>
      {picking ? (
        <TargetCardShell>
          <Box sx={{ alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, display: "flex", gap: 1, px: 2, py: 1.25 }}>
            <ErgSearchField onChange={(e) => m.setSearchQuery(e.target.value)} placeholder="Tìm học sinh..." sx={{ flex: 1 }} value={m.searchQuery} />
            <ErgButton onClick={() => { m.setSearchQuery(""); m.setSelectedStudentIds(new Set(m.students.map((s) => s.id))); }} size="small" startIcon={<RefreshIcon fontSize="small" />} variant="outlined">Đặt lại</ErgButton>
          </Box>
          <MobileStudentSelectionList allSelected={m.allSelected} isLoading={m.isClassLoading} onToggleAll={m.toggleSelectAll} onToggleStudent={m.toggleStudent} selectedIds={m.selectedStudentIds} students={m.filteredStudents} />
          <StudentSelectionTable allSelected={m.allSelected} isLoading={m.isClassLoading} onToggleAll={m.toggleSelectAll} onToggleStudent={m.toggleStudent} selectedIds={m.selectedStudentIds} students={m.filteredStudents} sx={{ display: { xs: "none", md: "block" } }} />
        </TargetCardShell>
      ) : null}
    </>
  );
}
