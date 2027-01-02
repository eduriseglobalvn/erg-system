import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import KeyIcon from "@mui/icons-material/Key";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ergCardRowSx, ErgPersonAvatar } from "@/components/erg-mui/erg-card-parts";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTable } from "@/components/erg-mui/erg-table";
import type { ClassroomStudent } from "@/domain/school/classroom-types";
import { gradeBandFor, type GradeBand } from "@/domain/school/grade-band";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { WITHDRAWAL_PENDING_LABEL } from "./student-withdrawal-report";

/** A–E from the average score; "none" while the student has handed in nothing to grade. */
export type RosterBand = GradeBand | "none";

export const ROSTER_BANDS: RosterBand[] = ["A", "B", "C", "D", "E", "none"];
const BAND_TONE = { A: "success", B: "info", C: "warning", D: "warning", E: "error", none: "neutral" } as const;

export const rosterBandOf = (student: ClassroomStudent): RosterBand =>
  student.completedAssignments === 0 && student.averageScore === 0 ? "none" : gradeBandFor(student.averageScore, student.status === "support");

export const needsSupport = (student: ClassroomStudent) => student.status === "support" || rosterBandOf(student) === "E";

// Read-only: a teacher's own classification is kept per subject, in Bảng điểm › Sổ điểm nhập tay (#671).
function BandChip({ student }: { student: ClassroomStudent }) {
  const band = rosterBandOf(student);
  return <ErgStatusChip dot={false} label={band === "none" ? "Chưa có điểm" : `Loại ${band}`} tone={BAND_TONE[band]} />;
}

/** Only what the teacher must know about the account; an ordinary student shows nothing. */
function AccountChip({ student }: { student: ClassroomStudent }) {
  if (student.pendingApproval) return <ErgStatusChip dot={false} label="Chờ PĐT duyệt" />;
  if (student.withdrawalRequested) return <ErgStatusChip dot={false} label={WITHDRAWAL_PENDING_LABEL} tone="warning" />;
  if (student.status === "support") return <ErgStatusChip dot={false} label="Cần hỗ trợ" tone="warning" />;
  return student.status === "ahead" ? <ErgStatusChip dot={false} label="Bứt tốc" tone="success" /> : null;
}

const scoreText = (student: ClassroomStudent) => (rosterBandOf(student) === "none" ? "—" : student.averageScore);
const scoreSx = (student: ClassroomStudent) => {
  const band = rosterBandOf(student);
  return { color: band === "E" ? "error.main" : band === "A" || band === "B" ? "success.dark" : band === "none" ? "text.secondary" : "text.primary", fontVariantNumeric: "tabular-nums" } as const;
};
const pendingSx = (student: ClassroomStudent) => (student.pendingApproval ? { opacity: 0.55 } : {});
const actionSx = { border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, height: 36, width: 36 } as const;

type RosterProps = {
  onOpen: (student: ClassroomStudent) => void;
  onResetPassword: (student: ClassroomStudent) => void;
  showClass: boolean;
  students: ClassroomStudent[];
};

export function ClassRosterTable({ onOpen, onResetPassword, showClass, students }: RosterProps) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <ErgTable sx={{ minWidth: 860 }}>
        <TableHead>
          <TableRow>
            <TableCell>Học sinh</TableCell>
            <TableCell>Xếp loại</TableCell>
            <TableCell align="right">Điểm TB</TableCell>
            <TableCell align="right">Đã xong</TableCell>
            <TableCell>Bài gần nhất</TableCell>
            <TableCell>Tài khoản</TableCell>
            <TableCell aria-label="Thao tác" />
          </TableRow>
        </TableHead>
        <TableBody>
          {students.map((student) => (
            <TableRow hover key={student.id} sx={pendingSx(student)}>
              <TableCell component="th" scope="row">
                <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
                  <ErgPersonAvatar name={student.name} />
                  <Box sx={{ minWidth: 0 }}>
                    <Link component="button" onClick={() => onOpen(student)} sx={{ color: "text.primary", display: "block", textAlign: "left" }} type="button" underline="hover" variant="subtitle2">{student.name}</Link>
                    <Typography color="text.secondary" component="p" variant="caption">{[showClass ? student.className : "", student.studentCode ?? student.username].filter(Boolean).join(" · ")}</Typography>
                  </Box>
                </Box>
              </TableCell>
              <TableCell><BandChip student={student} /></TableCell>
              <TableCell align="right"><Typography component="span" sx={scoreSx(student)} variant="subtitle1">{scoreText(student)}</Typography></TableCell>
              <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{student.completedAssignments} bài</TableCell>
              <TableCell>
                <Typography variant="body2">{student.currentAssignment}</Typography>
                <Typography color="text.secondary" component="p" variant="caption">{student.currentStage}</Typography>
              </TableCell>
              <TableCell><AccountChip student={student} /></TableCell>
              <TableCell align="right">
                <Box sx={{ display: "flex", gap: 0.75, justifyContent: "flex-end" }}>
                  <ErgIconButton label={`Cấp lại mật khẩu cho ${student.name}`} onClick={() => onResetPassword(student)} sx={actionSx}><KeyIcon fontSize="small" /></ErgIconButton>
                  <ErgIconButton label={`Xem hồ sơ ${student.name}`} onClick={() => onOpen(student)} sx={actionSx}><MoreHorizIcon fontSize="small" /></ErgIconButton>
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </ErgTable>
    </Box>
  );
}

export function ClassRosterList({ onOpen, showClass, students }: Omit<RosterProps, "onResetPassword">) {
  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {students.map((student) => (
        <Box component="li" key={student.id}>
          <ButtonBase onClick={() => onOpen(student)} sx={{ ...ergCardRowSx, ...pendingSx(student), textAlign: "left", width: "100%" }}>
            <ErgPersonAvatar name={student.name} size={40} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap variant="subtitle2">{student.name}</Typography>
              <Typography color="text.secondary" component="p" noWrap variant="caption">{[showClass ? student.className : "", `${student.completedAssignments} bài xong`, student.currentStage === "Chưa có lượt làm" ? "" : student.currentAssignment].filter(Boolean).join(" · ")}</Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.5 }}><BandChip student={student} /><AccountChip student={student} /></Box>
            </Box>
            <Box sx={{ flexShrink: 0, textAlign: "right" }}>
              <Typography component="p" sx={scoreSx(student)} variant="subtitle1">{scoreText(student)}</Typography>
              <Typography color="text.secondary" component="p" variant="caption">điểm TB</Typography>
            </Box>
            <ChevronRightRoundedIcon fontSize="small" sx={{ color: "text.disabled" }} />
          </ButtonBase>
        </Box>
      ))}
    </Box>
  );
}
