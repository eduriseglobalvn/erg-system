import { nameInitials } from "@/domain/formatters/format-initials";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import type { LivePresence } from "@/features/lms/components/assignment-progress-live";
import { scoreOnScale } from "@/features/lms/components/live-progress/class-overview-model";
import { QuestionMarksStrip } from "@/features/lms/components/assignment-progress-marks";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type ProgressRowStatus = "completed" | "inprogress" | "notstarted";

/** What the phone list needs from the page's StudentProgressRow (structural, so no import cycle). */
export type ProgressMobileRow = {
  id: string;
  name: string;
  userId?: string;
  score: number | null;
  /** Top of the scale `score` is on; absent means 100 (a percentage). */
  scoreMax?: number;
  status: ProgressRowStatus;
  timestamp: string;
  /** Live only, while the attempt runs. */
  presence?: LivePresence;
  /** Live only: "Câu 3/10 · 2 đúng · 1 sai". */
  detail?: string;
  /** Live only: per-question codes (assignment-progress-marks). */
  marks?: string;
  /** Live only: 0-based question on the student's screen. */
  current?: number;
};

const badge: Record<ProgressRowStatus, { label: string; tone: "success" | "info" | "warning" }> = {
  completed: { label: "Đã nộp", tone: "success" },
  inprogress: { label: "Đang làm", tone: "info" },
  notstarted: { label: "Chưa nộp", tone: "warning" },
};

const presenceBadge: Record<LivePresence, { label: string; tone: "info" | "neutral" | "error" }> = {
  active: { label: "Đang làm", tone: "info" },
  away: { label: "Rời tab", tone: "error" },
  idle: { label: "Đang treo", tone: "neutral" },
  left: { label: "Đã thoát", tone: "error" },
};

/** "800/1000": the score on the scale the server graded it, so teacher and student read the same figure. */
export function scoreLabel(row: Pick<ProgressMobileRow, "score" | "scoreMax">, empty = "-") {
  return row.score === null ? empty : scoreOnScale(row);
}

export function initialsOf(name: string) {
  return nameInitials(name) || "?";
}

function noteOf(row: ProgressMobileRow) {
  const time = row.timestamp && row.timestamp !== "—" ? row.timestamp : "";
  if (row.status === "completed") {
    return [row.score !== null ? `${scoreLabel(row)} điểm` : "Chưa có điểm", time && `nộp ${time}`].filter(Boolean).join(" · ");
  }
  if (row.status === "inprogress") return [row.detail || "Đang làm bài", time && `lúc ${time}`].filter(Boolean).join(" · ");
  return "Chưa mở bài";
}

/** Canvas `.li`: avatar initials, name, one-line note, status pill. */
export function ProgressStudentRow({ onGrade, onOpen, row }: { onGrade?: () => void; onOpen?: () => void; row: ProgressMobileRow }) {
  const { label, tone } = row.status === "inprogress" && row.presence ? presenceBadge[row.presence] : badge[row.status];
  return (
    <Box component="li" sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, minHeight: 56, px: 2, py: 1, "& + &": { borderTop: 1, borderColor: "divider" } }}>
      {/* A tap on the avatar or name opens the student's detail sheet. */}
      <Box
        aria-label={onOpen ? `Xem chi tiết ${row.name}` : undefined}
        component={onOpen ? ButtonBase : "div"}
        onClick={onOpen}
        sx={{ alignItems: "center", borderRadius: `${t.radius.control}px`, display: "flex", flex: 1, gap: 1.5, justifyContent: "flex-start", minHeight: 44, minWidth: 0, textAlign: "left" }}
      >
        <Avatar sx={{ bgcolor: t.color.primarySofter, color: "primary.main", height: 36, typography: "caption", fontWeight: "fontWeightBold", width: 36 }}>
          {initialsOf(row.name)}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{row.name}</Typography>
          <Typography color="text.secondary" noWrap variant="caption" component="p">{noteOf(row)}</Typography>
        </Box>
      </Box>
      {onGrade ? (
        <Button onClick={onGrade} sx={{ flexShrink: 0, minHeight: 44 }} variant="outlined">Chấm bài</Button>
      ) : (
        <ErgStatusChip dot={false} label={label} sx={{ flexShrink: 0 }} tone={tone} />
      )}
      {row.marks ? (
        // Under the row, aligned with the name (avatar 36 + gap 12).
        <Box sx={{ flexBasis: "100%", mt: -0.5, pl: 6 }}>
          <QuestionMarksStrip current={row.current} marks={row.marks} />
        </Box>
      ) : null}
    </Box>
  );
}
