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

/** From 900px the buttons keep one size and spare width goes to the name (up to 440px) and the gaps between buttons; when there is not enough room for both, the buttons drop under it. Follows the card, not the window. */
export function StudentAttendanceList({ activeStudentId, marks, onActive, onKeyDown, onMark, roster, students }: Props) {
  return (
    // tabIndex makes the list focusable so keys 1-4 work without a mouse.
    <Box aria-label="Danh sách học sinh" onKeyDown={onKeyDown} role="group" sx={{ outline: "none" }} tabIndex={0}>
      {students.map((student) => {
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
              columnGap: 1.5,
              display: "flex",
              flexWrap: "wrap",
              px: { md: 2, xs: 1.5 },
              py: { md: 0.5, xs: 1 },
              rowGap: 0.75,
              "@media (hover: hover)": { "&:hover": { bgcolor: color.primarySofter } },
            }}
          >
            <Box sx={{ alignItems: "baseline", display: "flex", flex: { md: "7 1 190px", xs: "999 1 190px" }, gap: 1, maxWidth: { md: 440 }, minWidth: 0 }}>
              <Typography color="text.secondary" component="span" sx={{ flex: "none", lineHeight: "inherit", textAlign: "right", width: 20 }} variant="caption">{roster.indexOf(student) + 1}</Typography>
              <Typography component="span" sx={{ minWidth: 0, overflowWrap: "anywhere" }} variant="body2">
                {name.family} <Box component="strong" sx={{ fontWeight: "fontWeightBold" }}>{name.given}</Box>
              </Typography>
            </Box>
            <Box aria-label={student.name} role="radiogroup" sx={{ bgcolor: { xs: color.surfaceMuted, md: "transparent" }, borderRadius: `${radius.control}px`, display: "flex", flex: { md: "3 1 352px", xs: "1 1 300px" }, justifyContent: "space-between" }}>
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
                      flex: { md: "0 0 88px", xs: "1 1 0" },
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
