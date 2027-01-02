import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";

import { nameInitials } from "@/domain/formatters/format-initials";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { usePresence, type Presence } from "../realtime/presence-store";

type Tint = { background: string; text: string };
const tint = ({ bg, color }: { bg: string; color: string }): Tint => ({ background: bg, text: color });
const TONES: Record<string, Tint> = { TEACHER: tint(t.statusTint.warning), STAFF: tint(t.statusTint.error), GROUP: tint(t.statusTint.info), ROOM: tint(t.statusTint.success) };
/** Conversations of several people: drawn as an icon, with no presence. */
const isShared = (role?: string) => role === "GROUP" || role === "ROOM";
// Students get one of these by their id, so a list of people is not a wall of grey circles.
const PALETTE: Tint[] = [t.schedule.tones.blue, t.schedule.tones.purple, t.schedule.tones.orange, t.schedule.tones.green, t.schedule.tones.pink, t.schedule.tones.teal];

function toneOf(userId: string, role?: string) {
  if (TONES[role ?? ""]) return TONES[role ?? ""];
  let sum = 0;
  for (const char of userId) sum += char.charCodeAt(0);
  return PALETTE[sum % PALETTE.length];
}

export function presenceLabel({ online, lastSeenAt }: Presence, now = Date.now()) {
  if (online) return "Đang hoạt động";
  if (!lastSeenAt) return "Ngoại tuyến";
  const minutes = Math.max(1, Math.floor((now - new Date(lastSeenAt).getTime()) / 60_000));
  // Rough on purpose: minutes, hours, days, weeks.
  if (minutes < 60) return `Hoạt động ${minutes} phút trước`;
  if (minutes < 24 * 60) return `Hoạt động ${Math.floor(minutes / 60)} giờ trước`;
  const days = Math.floor(minutes / (24 * 60));
  if (days < 7) return `Hoạt động ${days} ngày trước`;
  if (days < 60) return `Hoạt động ${Math.floor(days / 7)} tuần trước`;
  return `Hoạt động ${formatDateTimeVi(lastSeenAt)}`;
}

export function ChatAvatar({ userId, name, role, size = 40 }: { userId: string; name: string; role?: string; size?: number }) {
  const { online } = usePresence(userId);
  const tone = toneOf(userId, role);
  // Offline people keep a grey dot on list-sized avatars, so the state is always readable; tiny ones only show green.
  const dot = size >= 72 ? 16 : size >= 40 ? 13 : 10;
  return (
    <Badge
      anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      invisible={!userId || (!online && size < 40)}
      overlap="circular"
      sx={{ flexShrink: 0, "& .MuiBadge-badge": { bgcolor: online ? t.statusTint.success.dot : t.statusTint.neutral.dot, border: 2, borderColor: "background.paper", borderRadius: "50%", height: dot, minWidth: dot, width: dot } }}
      variant="dot"
    >
      <Avatar aria-hidden sx={{ bgcolor: tone.background, color: tone.text, fontWeight: "fontWeightBold", height: size, typography: size > 56 ? "h5" : size < 32 ? "caption" : "subtitle2", width: size }}>{isShared(role) ? <GroupsRoundedIcon sx={{ height: "60%", width: "60%" }} /> : nameInitials(name)}</Avatar>
    </Badge>
  );
}
