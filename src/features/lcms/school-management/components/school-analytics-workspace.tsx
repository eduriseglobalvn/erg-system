import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { ErgMetricStrip } from "@/components/erg-mui/erg-metric-card";
import { SchoolBar, schoolListTableSx } from "@/features/lcms/school-management/components/school-list-parts";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";
import { scoreText } from "@/features/lms/api/lms-class-score-board-api";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** What needs following up in one school: the figures, each class's size and teacher, and the subjects taught. */
export function SchoolAnalyticsWorkspace({ school }: { school: PartnerSchool }) {
  const navigate = useNavigate();
  const summary = summarizeSchool(school);
  const at = `?schoolId=${encodeURIComponent(school.id)}`;
  const go = (path: string) => void navigate({ href: adminPath(path) });
  const largest = Math.max(0, ...school.classes.map((classroom) => classroom.studentCount));
  const withoutTeacher = school.classes.filter((classroom) => !classroom.homeroomTeacher).length;
  const subjects = [...school.subjects].sort((a, b) => b.studentCount - a.studentCount);

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <ErgMetricStrip
        items={[
          { hint: school.studentStats ? `${school.studentStats.studying.toLocaleString("vi-VN")} đang học` : undefined, label: "Học sinh", value: summary.studentCount.toLocaleString("vi-VN") },
          summary.atRiskCount
            ? { hint: <Follow>Xem danh sách</Follow>, label: "Cần theo dõi", onClick: () => go(`/schools/students${at}&status=at-risk`), value: summary.atRiskCount }
            : { hint: "Không có học sinh nào", label: "Cần theo dõi", value: 0 },
          withoutTeacher
            ? { hint: <Follow>Phân công giáo viên</Follow>, label: "Lớp chưa có giáo viên", onClick: () => go(`/schools/class-teachers${at}`), value: withoutTeacher }
            : { hint: `Đủ ${summary.classCount} lớp`, label: "Lớp chưa có giáo viên", value: 0 },
          // The average is on the 0–1000 scale of the class score board, not a percent (owner rule 24/12/2026).
          { hint: summary.averageScore === null ? "Chưa có bài được chấm" : `${summary.scoredStudentCount} học sinh có điểm, thang 1000`, label: "Điểm trung bình", value: summary.averageScore === null ? null : scoreText(summary.averageScore) },
        ]}
      />

      <Box sx={{ alignItems: "start", columnGap: 5, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 300px" }, rowGap: 3 }}>
        <Box component="section">
          <Typography component="h2" sx={{ mb: 0.5 }} variant="h5">{summary.classCount} lớp</Typography>
          <Table aria-label="Các lớp của trường" sx={schoolListTableSx}>
            <TableHead>
              <TableRow><TableCell>Lớp</TableCell><TableCell>Sĩ số</TableCell><TableCell>Giáo viên phụ trách</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {school.classes.map((classroom) => (
                <TableRow hover key={classroom.id} onClick={() => go(`/schools/scores${at}&classId=${encodeURIComponent(classroom.id)}`)} sx={{ cursor: "pointer" }}>
                  <TableCell>
                    <ButtonBase aria-label={`Xem bảng điểm lớp ${classroom.name}`} sx={{ borderRadius: 1, fontWeight: "fontWeightMedium", typography: "subtitle2", "&:focus-visible": { boxShadow: t.shadow.focus } }}>{classroom.name}</ButtonBase>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ alignItems: "center", display: "inline-flex", gap: 1.25 }}>
                      <Box component="span" sx={{ minWidth: 24, textAlign: "right" }}>{classroom.studentCount}</Box>
                      <Box component="span" sx={{ display: { xs: "none", sm: "inline-flex" } }}><SchoolBar max={largest} value={classroom.studentCount} width={120} /></Box>
                    </Box>
                  </TableCell>
                  <TableCell>{classroom.homeroomTeacher || <Box component="span" sx={{ color: "warning.dark" }}>Chưa phân công</Box>}</TableCell>
                </TableRow>
              ))}
              {school.classes.length ? null : <TableRow><TableCell colSpan={3} sx={{ color: "text.secondary" }}>Trường chưa có lớp nào.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Box>

        <Box component="section">
          <Typography component="h2" sx={{ mb: 0.5 }} variant="h5">{summary.subjectCount} môn học</Typography>
          <Table aria-label="Các môn của trường" sx={schoolListTableSx}>
            <TableHead><TableRow><TableCell>Môn</TableCell><TableCell align="right">Học sinh</TableCell></TableRow></TableHead>
            <TableBody>
              {subjects.map((subject) => <TableRow key={subject.id}><TableCell>{subject.name}</TableCell><TableCell align="right">{subject.studentCount.toLocaleString("vi-VN")}</TableCell></TableRow>)}
              {subjects.length ? null : <TableRow><TableCell colSpan={2} sx={{ color: "text.secondary" }}>Trường chưa gán môn nào.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Box>
      </Box>
    </Box>
  );
}

const Follow = ({ children }: { children: string }) => <Box component="span" sx={{ color: "primary.main" }}>{children}</Box>;

export type SchoolSummary = {
  atRiskCount: number;
  averageScore: number | null;
  classCount: number;
  scoredStudentCount: number;
  studentCount: number;
  subjectCount: number;
};

export function summarizeSchool(school: PartnerSchool): SchoolSummary {
  return {
    atRiskCount: school.studentStats?.atRisk ?? 0,
    averageScore: typeof school.averageScore === "number" ? Math.round(school.averageScore) : null,
    classCount: school.classCount ?? school.classes.length,
    scoredStudentCount: school.scoredStudentCount ?? 0,
    studentCount: school.studentCount ?? 0,
    subjectCount: school.subjects.length,
  };
}

export function buildSchoolSummaryCsv(school: PartnerSchool, summary = summarizeSchool(school)) {
  const rows = [
    ["metric", "value"],
    ["schoolId", school.id],
    ["schoolName", school.name],
    ["studentCount", summary.studentCount],
    ["classCount", summary.classCount],
    ["subjectCount", summary.subjectCount],
    ["averageScore", summary.averageScore ?? ""],
    ["atRiskCount", summary.atRiskCount],
  ];
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

export function downloadSchoolSummary(school: PartnerSchool, summary = summarizeSchool(school)) {
  const blob = new Blob([buildSchoolSummaryCsv(school, summary)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `erg-school-summary-${school.id}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return text.includes(",") || text.includes('"') ? `"${text.replace(/"/g, '""')}"` : text;
}
