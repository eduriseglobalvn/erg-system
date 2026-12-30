import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { splitStudentName } from "@/domain/school/student-name-order";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { markLabels } from "../attendance-copy";
import { ATTENDANCE_MARKS, type AttendanceMark, type AttendanceStudent, type MarkMap } from "../attendance-model";

type Props = {
  /** The week is locked or the lesson has not begun: the marks are shown but cannot change. */
  disabled?: boolean;
  activeStudentId: string | null;
  marks: MarkMap;
  onActive: (studentId: string) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
  onMark: (studentId: string, mark: AttendanceMark) => void;
  /** The whole class: a pupil keeps their number while a search hides the others. */
  roster: AttendanceStudent[];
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

/** One line per pupil from 768px; below that the buttons go under the name. Fixed-size buttons, so spare width becomes space between them. */
const WIDE = "@media (min-width: 768px)";
const rowSx = {
  alignItems: "center",
  borderTop: `1px solid ${color.divider}`,
  columnGap: 1,
  display: "grid",
  gridTemplateColumns: "28px minmax(0, 1fr) 88px",
  px: { md: 2, xs: 1.5 },
  rowGap: 0.75,
  [WIDE]: { columnGap: 2, gridTemplateColumns: "32px minmax(150px, 2.2fr) minmax(70px, 1fr) minmax(352px, 5fr)" },
} as const;
const headings = [["STT", "right"], ["Họ và tên đệm", "left"], ["Tên", "left"], ["Trạng thái", "center"]] as const;

export function StudentAttendanceList({ activeStudentId, disabled = false, marks, onActive, onKeyDown, onMark, roster, students }: Props) {
  return (
    // tabIndex makes the list focusable so keys 1-4 work without a mouse.
    <Box aria-label="Danh sách học sinh" onKeyDown={onKeyDown} role="group" sx={{ outline: "none" }} tabIndex={0}>
      <Box sx={{ ...rowSx, bgcolor: color.surfaceMuted, py: 1 }}>
        {headings.map(([label, textAlign], index) => (
          <Typography color="text.secondary" component="span" key={label} noWrap sx={{ fontWeight: "fontWeightBold", textAlign, ...(index === 3 ? { display: "none", [WIDE]: { display: "block" } } : {}) }} variant="caption">{label}</Typography>
        ))}
      </Box>
      {students.map((student) => {
        const current = marks[student.id] ?? "present";
        const name = splitStudentName(student.name);
        return (
          <Box
            key={student.id}
            onClick={() => onActive(student.id)}
            sx={{
              ...rowSx,
              bgcolor: student.id === activeStudentId ? color.primarySofter : current === "absentUnexcused" ? classLog.rowAbsent : undefined,
              py: { md: 0.5, xs: 1 },
              "@media (hover: hover)": { "&:hover": { bgcolor: color.primarySofter } },
            }}
          >
            <Typography color="text.secondary" component="span" sx={{ textAlign: "right" }} variant="caption">{roster.indexOf(student) + 1}</Typography>
            <Typography component="span" sx={{ overflowWrap: "anywhere" }} variant="body2">{name.family}</Typography>
            <Typography component="strong" sx={{ fontWeight: "fontWeightBold", overflowWrap: "anywhere" }} variant="body2">{name.given}</Typography>
            <Box aria-label={student.name} role="radiogroup" sx={{ bgcolor: color.surfaceMuted, borderRadius: `${radius.control}px`, display: "flex", gridColumn: "1 / -1", justifyContent: "space-between", [WIDE]: { bgcolor: "transparent", gridColumn: "auto" } }}>
              {ATTENDANCE_MARKS.map((mark) => {
                const on = current === mark;
                const tint = MARK_TINT[mark];
                return (
                  <ButtonBase
                    aria-checked={on}
                    aria-label={`${student.name}: ${markLabels[mark]}`}
                    disabled={disabled}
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
                      [WIDE]: { flex: "0 0 88px" },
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
