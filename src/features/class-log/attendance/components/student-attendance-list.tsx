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

/** One cell per pupil, like a class board: the marks sit right under the name at every width, and only pupils who are late or away carry colour. Columns follow the card, not the window. */
export function StudentAttendanceList({ activeStudentId, marks, onActive, onKeyDown, onMark, students }: Props) {
  return (
    // tabIndex makes the list focusable so keys 1-4 work without a mouse.
    <Box
      aria-label="Danh sách học sinh"
      onKeyDown={onKeyDown}
      role="group"
      sx={{ borderTop: `1px solid ${color.divider}`, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 272px), 1fr))", mb: "-1px", mr: "-1px", outline: "none" }}
      tabIndex={0}
    >
      {students.map((student, index) => {
        const current = marks[student.id] ?? "present";
        const name = splitStudentName(student.name);
        const away = current !== "present";
        return (
          <Box
            key={student.id}
            onClick={() => onActive(student.id)}
            sx={{
              bgcolor: away ? MARK_TINT[current].bg : undefined,
              borderBottom: `1px solid ${color.divider}`,
              borderRight: `1px solid ${color.divider}`,
              boxShadow: student.id === activeStudentId ? `inset 0 0 0 2px ${color.primary}` : undefined,
              display: "flex",
              flexDirection: "column",
              gap: 1,
              justifyContent: "space-between",
              p: 1.5,
            }}
          >
            <Box sx={{ alignItems: "baseline", display: "flex", gap: 1 }}>
              <Typography component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }} variant="body2">
                {name.family} <Box component="strong" sx={{ fontWeight: "fontWeightBold" }}>{name.given}</Box>
              </Typography>
              <Typography color="text.secondary" component="span" sx={{ flex: "none" }} variant="caption">{index + 1}</Typography>
            </Box>
            <Box aria-label={student.name} role="radiogroup" sx={{ bgcolor: away ? color.surface : color.surfaceMuted, borderRadius: `${radius.control}px`, display: "flex" }}>
              {ATTENDANCE_MARKS.map((mark) => {
                const on = current === mark;
                const tint = MARK_TINT[mark];
                const quiet = mark === "present";
                return (
                  <ButtonBase
                    aria-checked={on}
                    aria-label={`${student.name}: ${markLabels[mark]}`}
                    key={mark}
                    onClick={() => onMark(student.id, mark)}
                    role="radio"
                    sx={{
                      bgcolor: on ? (quiet ? color.surface : tint.bg) : "transparent",
                      border: `1px solid ${on ? (quiet ? color.border : tint.edge) : "transparent"}`,
                      borderRadius: `${radius.control}px`,
                      color: on ? (quiet ? "text.primary" : tint.color) : color.textMuted,
                      flex: "1 1 0",
                      height: { md: 32, xs: 44 },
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
