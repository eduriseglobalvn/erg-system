import type { ElementType } from "react";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import DnsRoundedIcon from "@mui/icons-material/DnsRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import GradeRoundedIcon from "@mui/icons-material/GradeRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListSubheader from "@mui/material/ListSubheader";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgEmptyState, ErgErrorState, ErgTabCount, ergChipTabsSx } from "@/components/erg-mui";
import { formatListTimeVi } from "@/domain/formatters/format-date";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { INBOX_CHIPS, type InboxChip, type InboxEntry, type InboxEntryKind } from "./student-inbox-entries";

const KIND: Record<InboxEntryKind, { label: string; Icon: ElementType; tone: keyof typeof t.statusTint }> = {
  THREAD: { label: "Hỏi giáo viên", Icon: ForumRoundedIcon, tone: "success" },
  CLASS: { label: "Thông báo lớp", Icon: CampaignRoundedIcon, tone: "info" },
  DISCUSSION: { label: "Thảo luận lớp", Icon: ForumRoundedIcon, tone: "info" },
  RANK: { label: "Thi đua", Icon: EmojiEventsRoundedIcon, tone: "warning" },
  CENTER: { label: "Trung tâm", Icon: CampaignRoundedIcon, tone: "warning" },
  REMINDER: { label: "Nhắc việc", Icon: NotificationsActiveRoundedIcon, tone: "warning" },
  HOMEWORK: { label: "Bài tập mới", Icon: AssignmentRoundedIcon, tone: "info" },
  RESULT: { label: "Kết quả", Icon: GradeRoundedIcon, tone: "success" },
  SYSTEM: { label: "Hệ thống", Icon: DnsRoundedIcon, tone: "neutral" },
};
const groupSx = { bgcolor: "transparent", color: "text.secondary", lineHeight: 2.5, px: 2, typography: "caption" } as const;
const clamp1 = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

type ListPaneProps = {
  chip: InboxChip;
  entries: ReadonlyArray<InboxEntry>;
  failed: boolean;
  loading: boolean;
  selectedKey: string | null;
  unreadCount: number;
  threadUnread: number;
  onChip: (chip: InboxChip) => void;
  onRetry: () => void;
  onSelect: (entry: InboxEntry) => void;
};

/** Left column of H12 / the N14 list: filter chips and one merged list of question threads and notifications. */
export function StudentInboxListPane({ chip, entries, failed, loading, selectedKey, unreadCount, threadUnread, onChip, onRetry, onSelect }: ListPaneProps) {
  const pinned = entries.filter((entry) => entry.pinned).length;
  const row = (entry: InboxEntry) => <InboxRow key={entry.key} entry={entry} selected={entry.key === selectedKey} onSelect={onSelect} />;
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1.5, alignContent: "start", minWidth: 0 }}>
      <Tabs aria-label="Lọc hộp thư" value={chip} onChange={(_, value: InboxChip) => onChip(value)} variant="scrollable" scrollButtons="auto" sx={ergChipTabsSx}>
        {INBOX_CHIPS.map((tab) => (
          <Tab key={tab.id} value={tab.id} iconPosition="end" icon={tab.id === "UNREAD" || tab.id === "THREAD" ? <ErgTabCount count={tab.id === "UNREAD" ? unreadCount : threadUnread} /> : undefined} label={tab.label} />
        ))}
      </Tabs>
      {loading ? (
        <ContentPendingSkeleton />
      ) : failed ? (
        <ErgErrorState title="Không tải được hộp thư" description="Kiểm tra kết nối rồi thử lại." action={<ErgButton variant="outlined" onClick={onRetry}>Thử lại</ErgButton>} />
      ) : entries.length ? (
        <List aria-label="Danh sách hộp thư" disablePadding sx={{ bgcolor: "background.paper", border: { xs: 1, md: 0 }, borderColor: "divider", borderRadius: { xs: `${t.radius.card}px`, md: 0 }, overflow: "hidden", "& > :last-child": { borderBottom: 0 } }}>
          {/* Pinned rows are sorted first (mergeInboxEntries); the two headings only appear when both groups exist. */}
          {pinned > 0 ? <ListSubheader disableSticky sx={groupSx}>{`Cần xem ngay (${pinned})`}</ListSubheader> : null}
          {entries.slice(0, pinned).map(row)}
          {pinned > 0 && pinned < entries.length ? <ListSubheader disableSticky sx={groupSx}>Còn lại</ListSubheader> : null}
          {entries.slice(pinned).map(row)}
        </List>
      ) : (
        <ErgEmptyState title="Hộp thư trống." description="Tin nhắn của thầy cô và thông báo của lớp sẽ hiện ở đây." />
      )}
    </Box>
  );
}

function InboxRow({ entry, selected, onSelect }: { entry: InboxEntry; selected: boolean; onSelect: (entry: InboxEntry) => void }) {
  const { label: kindLabel, Icon, tone } = KIND[entry.kind];
  const label = /badge/i.test(entry.notification?.eventType ?? "") ? "Huy hiệu" : kindLabel;
  const tint = t.statusTint[tone];
  const flagTint = entry.flag ? t.statusTint[entry.flag.tone] : null;
  // Three levels: pinned (tinted, coloured bar), unread (primary bar, bold), read (quiet).
  const bar = entry.pinned && flagTint ? flagTint.dot : entry.unread ? "primary.main" : "transparent";
  return (
    <ListItemButton
      aria-current={selected ? "true" : undefined}
      aria-label={[entry.flag?.label, entry.unread && "Chưa đọc", label, entry.title].filter(Boolean).join(", ")}
      selected={selected}
      onClick={() => onSelect(entry)}
      sx={{
        alignItems: "flex-start", gap: 1.5, px: 2, py: 1.5, borderBottom: 1, borderColor: "divider", borderLeft: 3, borderLeftColor: bar,
        bgcolor: entry.pinned && flagTint ? flagTint.bg : undefined, minWidth: 0, "&.Mui-selected": { bgcolor: t.color.primarySofter, borderLeftColor: "primary.main" },
      }}
    >
      <Box aria-hidden sx={{ display: "grid", placeItems: "center", width: 32, height: 32, flexShrink: 0, borderRadius: `${t.radius.sm}px`, bgcolor: tint.bg, color: tint.dot }}>
        <Icon fontSize="small" />
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="caption" sx={{ flex: 1, minWidth: 0, color: tint.color, fontWeight: "fontWeightBold", textTransform: "uppercase", ...clamp1 }}>{label}</Typography>
          <Typography variant="caption" sx={{ flexShrink: 0, color: "text.secondary" }}>{formatListTimeVi(entry.at).replace(new RegExp("/" + new Date().getFullYear() + "$"), "")}</Typography>
          {entry.unread ? <Box aria-hidden sx={{ width: 8, height: 8, flexShrink: 0, borderRadius: "50%", bgcolor: "primary.main" }} /> : null}
        </Box>
        <Box sx={{ alignItems: "center", display: "flex", gap: 0.75, minWidth: 0 }}>
          {entry.flag && flagTint ? <Box component="span" sx={{ bgcolor: flagTint.dot, borderRadius: `${t.radius.chip}px`, color: "common.white", flexShrink: 0, px: 1, typography: "caption", fontWeight: "fontWeightBold" }}>{entry.flag.label}</Box> : null}
          <Typography variant="subtitle2" sx={{ ...clamp1, color: entry.unread || entry.pinned ? "text.primary" : "text.secondary", fontWeight: entry.unread || entry.pinned ? "fontWeightBold" : "fontWeightRegular" }}>{entry.title}</Typography>
        </Box>
        {entry.preview ? <Typography variant="body2" sx={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", overflowWrap: "anywhere", color: "text.secondary" }}>{entry.preview}</Typography> : null}
      </Box>
    </ListItemButton>
  );
}
