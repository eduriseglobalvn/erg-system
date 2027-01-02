import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgPersonAvatar } from "@/components/erg-mui/erg-card-parts";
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

/** Two columns of pupils when there is room, one line each; on a phone the buttons go under the name. */
const WIDE = "@media (min-width: 768px)";
const TWO = "@media (min-width: 1280px)";

export function StudentAttendanceList({ activeStudentId, disabled = false, marks, onActive, onKeyDown, onMark, roster, students }: Props) {
  return (
    // tabIndex makes the list focusable so keys 1-4 work without a mouse.
    <Box aria-label="Danh sách học sinh" onKeyDown={onKeyDown} role="group" sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", outline: "none", overflow: "hidden", [TWO]: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } }} tabIndex={0}>
      {students.map((student) => {
        const current = marks[student.id] ?? "present";
        const name = splitStudentName(student.name);
        return (
          <Box
            key={student.id}
            onClick={() => onActive(student.id)}
            sx={{
              alignItems: "center",
              bgcolor: student.id === activeStudentId ? color.primarySofter : current === "present" ? undefined : MARK_TINT[current].bg,
              borderTop: `1px solid ${color.divider}`,
              columnGap: 1.25,
              display: "grid",
              gridTemplateColumns: "20px 36px minmax(0, 1fr)",
              px: { md: 2, xs: 1.5 },
              py: { md: 1, xs: 1.25 },
              rowGap: 1,
              [WIDE]: { gridTemplateColumns: "24px 36px minmax(0, 1fr) auto" },
              [TWO]: { "&:nth-of-type(odd)": { borderRight: `1px solid ${color.divider}` } },
              "@media (hover: hover)": { "&:hover": { bgcolor: color.primarySofter } },
            }}
          >
            <Typography color="text.secondary" component="span" sx={{ textAlign: "right" }} variant="caption">{roster.indexOf(student) + 1}</Typography>
            <ErgPersonAvatar name={student.name} />
            <Typography component="span" sx={{ minWidth: 0, overflowWrap: "anywhere" }} variant="body2">
              <span>{name.family}</span> <Box component="strong" sx={{ fontWeight: "fontWeightBold" }}>{name.given}</Box>
            </Typography>
            <Box aria-label={student.name} role="radiogroup" sx={{ display: "flex", gap: 0.75, gridColumn: "1 / -1", [WIDE]: { gridColumn: "auto" } }}>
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
                      bgcolor: on ? tint.color : color.surface,
                      border: `1px solid ${on ? tint.color : color.border}`,
                      borderRadius: `${radius.control}px`,
                      color: on ? color.onPrimary : color.textMuted,
                      flex: "1 1 0",
                      height: { md: 34, xs: 44 },
                      minWidth: 0,
                      "&.Mui-disabled": { opacity: on ? 0.7 : 0.5 },
                      [WIDE]: { flex: "0 0 62px" },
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
