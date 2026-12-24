import type { ReactNode } from "react";
import FavoriteIcon from "@mui/icons-material/FavoriteRounded";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorderRounded";
import HelpIcon from "@mui/icons-material/HelpOutlineRounded";
import SchoolIcon from "@mui/icons-material/SchoolRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { color, statusTint } = ergEnterpriseTokens;

export const threadIconSx = { fontSize: ergEnterpriseTokens.size.iconSm };

/** Subject pill (Toán, Ngữ văn...) in the info tint. */
export function SubjectTag({ label }: { label: string }) {
  return (
    <Typography component="span" sx={{ bgcolor: statusTint.info.bg, borderRadius: `${ergEnterpriseTokens.radius.chip}px`, color: statusTint.info.color, px: 1, py: 0.25, typography: "caption", fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>
      {label}
    </Typography>
  );
}

/** "Giáo viên" pill next to a teacher's or admin's name, so their answers stand out from students'. */
export function TeacherBadge() {
  return (
    <Typography component="span" sx={{ bgcolor: color.primary, borderRadius: `${ergEnterpriseTokens.radius.chip}px`, color: color.surface, px: 1, py: 0.25, typography: "caption", fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>
      Giáo viên
    </Typography>
  );
}

/** Says who asked: a question the teacher put to the class, or one a student asked. */
export function PostTypeBadge({ teacher }: { teacher: boolean }) {
  const tint = teacher ? statusTint.success : statusTint.neutral;
  return (
    <Typography component="span" sx={{ alignItems: "center", bgcolor: tint.bg, borderRadius: `${ergEnterpriseTokens.radius.chip}px`, color: tint.color, display: "inline-flex", gap: 0.5, px: 1, py: 0.25, typography: "caption", fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>
      {teacher ? <SchoolIcon sx={threadIconSx} /> : <HelpIcon sx={threadIconSx} />}
      {teacher ? "Câu hỏi của giáo viên" : "Câu hỏi của học sinh"}
    </Typography>
  );
}

/** Teacher names read in the primary colour. */
export const teacherNameSx = { color: color.primary } as const;

export function ThreadAvatar({ initials, size = 36, tone = "neutral" }: { initials: string; size?: number; tone?: "neutral" | "me" | "teacher" }) {
  const palette = tone === "me" ? { bg: color.primary, fg: color.surface } : tone === "teacher" ? { bg: statusTint.success.bg, fg: statusTint.success.color } : { bg: statusTint.neutral.bg, fg: statusTint.neutral.color };
  return <Avatar sx={{ bgcolor: palette.bg, color: palette.fg, height: size, typography: "caption", fontWeight: "fontWeightBold", width: size }}>{initials}</Avatar>;
}

function Stat({ children, icon, tone }: { children: ReactNode; icon: ReactNode; tone?: string }) {
  return (
    <Box component="span" sx={{ alignItems: "center", color: tone ?? color.textMuted, display: "inline-flex", gap: 0.5, typography: "caption", fontWeight: "fontWeightMedium" }}>
      {icon}
      {children}
    </Box>
  );
}

/** Heart button: filled and red once the viewer reacted. Tapping sets or clears the viewer reaction. */
export function HeartButton({ active, count, label, onClick }: { active: boolean; count: number; label: string; onClick: () => void }) {
  return (
    <ButtonBase aria-label={label} aria-pressed={active} onClick={onClick} sx={{ borderRadius: `${ergEnterpriseTokens.radius.control}px` }}>
      <Stat icon={active ? <FavoriteIcon sx={threadIconSx} /> : <FavoriteBorderIcon sx={threadIconSx} />} tone={active ? color.danger : undefined}>{count}</Stat>
    </ButtonBase>
  );
}
