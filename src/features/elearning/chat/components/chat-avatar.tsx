import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";

import { nameInitials } from "@/domain/formatters/format-initials";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { usePresence, type Presence } from "../realtime/presence-store";

const TONES: Record<string, { bg: string; color: string }> = {
  TEACHER: t.statusTint.warning,
  STAFF: t.statusTint.error,
};

export function presenceLabel({ online, lastSeenAt }: Presence, now = Date.now()) {
  if (online) return "Đang hoạt động";
  if (!lastSeenAt) return "Ngoại tuyến";
  const minutes = Math.max(1, Math.floor((now - new Date(lastSeenAt).getTime()) / 60_000));
  if (minutes < 60) return `Hoạt động ${minutes} phút trước`;
  if (minutes < 24 * 60) return `Hoạt động ${Math.floor(minutes / 60)} giờ trước`;
  return `Hoạt động ${formatDateTimeVi(lastSeenAt)}`;
}

export function ChatAvatar({ userId, name, role }: { userId: string; name: string; role?: string }) {
  const { online } = usePresence(userId);
  const tone = TONES[role ?? ""] ?? { bg: t.color.surfaceMuted, color: "text.secondary" };
  return (
    <Badge
      anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      invisible={!online}
      overlap="circular"
      sx={{ flexShrink: 0, "& .MuiBadge-badge": { bgcolor: t.statusTint.success.dot, border: 2, borderColor: "background.paper", borderRadius: "50%", height: 12, width: 12 } }}
      variant="dot"
    >
      <Avatar aria-hidden sx={{ bgcolor: tone.bg, color: tone.color, typography: "subtitle2" }}>{nameInitials(name)}</Avatar>
    </Badge>
  );
}
