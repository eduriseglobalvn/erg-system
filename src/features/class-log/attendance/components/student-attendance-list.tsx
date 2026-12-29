import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { splitStudentName } from "@/domain/school/student-name-order";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { markLabels } from "../attendance-copy";
import { ATTENDANCE_MARKS, type AttendanceMark, type AttendanceStudent, type MarkMap } from "../attendance-model";

type Props = {
  activeStudentId: string | null;
  marks: MarkMap;
  onActive: (studentId: string) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
  onMark: (studentId: string, mark: AttendanceMark) => void;
  students: AttendanceStudent[];
};

const { classLog, color, radius } = ergEnterpriseTokens;
/** Same four tones as the board: Có mặt xanh lá, Muộn cam, Vắng K đỏ, Vắng P xanh dương (edge = selected border). */
export const MARK_TINT: Record<AttendanceMark, { bg: string; color: string; edge: string }> = {
  absentExcused: classLog.absentP,
  absentUnexcused: classLog.absentK,
  late: classLog.late,
  present: classLog.present,
};

/** The name takes what is left and wraps; when there is not enough room for both, the buttons drop under it. On a wide card the list runs in 2 or 3 columns, read top to bottom. Follows the card, not the window. */
export function StudentAttendanceList({ activeStudentId, marks, onActive, onKeyDown, onMark, students }: Props) {
  return (
    // tabIndex makes the list focusable so keys 1-4 work without a mouse.
    <Box aria-label="Danh sách học sinh" onKeyDown={onKeyDown} role="group" sx={{ columnGap: 0, columnRule: `1px solid ${color.divider}`, columns: "520px 3", outline: "none" }} tabIndex={0}>
      {students.map((student, index) => {
        const current = marks[student.id] ?? "present";
        const name = splitStudentName(student.name);
        return (
          <Box
            key={student.id}
            onClick={() => onActive(student.id)}
            sx={{
              alignItems: "center",
              bgcolor: student.id === activeStudentId ? color.primarySofter : current === "absentUnexcused" ? classLog.rowAbsent : undefined,
              borderTop: `1px solid ${color.divider}`,
              breakInside: "avoid",
              columnGap: 1.5,
              display: "flex",
              flexWrap: "wrap",
              px: { md: 2, xs: 1.5 },
              py: { md: 0.5, xs: 1 },
              rowGap: 0.75,
            }}
          >
            <Box sx={{ alignItems: "baseline", display: "flex", flex: "999 1 190px", gap: 1, minWidth: 0 }}>
              <Typography color="text.secondary" component="span" sx={{ flex: "none", lineHeight: "inherit", textAlign: "right", width: 20 }} variant="caption">{index + 1}</Typography>
              <Typography component="span" sx={{ minWidth: 0, overflowWrap: "anywhere" }} variant="body2">
                {name.family} <Box component="strong" sx={{ fontWeight: "fontWeightBold" }}>{name.given}</Box>
              </Typography>
            </Box>
            <Box aria-label={student.name} role="radiogroup" sx={{ bgcolor: color.surfaceMuted, borderRadius: `${radius.control}px`, display: "flex", flex: "1 1 280px" }}>
              {ATTENDANCE_MARKS.map((mark) => {
                const on = current === mark;
                const tint = MARK_TINT[mark];
                return (
                  <ButtonBase
                    aria-checked={on}
                    aria-label={`${student.name}: ${markLabels[mark]}`}
                    key={mark}
                    onClick={() => onMark(student.id, mark)}
                    role="radio"
                    sx={{
                      bgcolor: on ? tint.bg : "transparent",
                      border: `1px solid ${on ? tint.edge : "transparent"}`,
                      borderRadius: `${radius.control}px`,
                      color: on ? tint.color : color.textMuted,
                      flex: "1 1 0",
                      height: { md: 34, xs: 44 },
                      minWidth: 0,
                    }}
                  >
                    <Typography component="span" noWrap sx={{ fontWeight: on ? "fontWeightBold" : undefined }} variant="caption">{markLabels[mark]}</Typography>
                  </ButtonBase>
                );
              })}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
