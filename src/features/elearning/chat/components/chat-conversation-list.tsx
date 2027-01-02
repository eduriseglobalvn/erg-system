import { useState, type ReactNode } from "react";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import InputBase from "@mui/material/InputBase";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";

import { foldSearchText } from "@/domain/formatters/search-text";
import { formatListTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatConversation } from "../api/chat-api";
import { ChatAvatar, presenceLabel } from "./chat-avatar";
import { ChatMorePeople } from "./chat-more-people";
import { uniqueContacts, type RailPerson } from "./chat-online-panel";
import { useOnlinePresence, usePresence } from "../realtime/presence-store";

export const SUPPORT_STATUS: Record<string, string> = { OPEN: "Đã gửi", IN_PROGRESS: "Đang xử lý", DONE: "Đã xong" };

export const isGroupChat = (conversation: Pick<ChatConversation, "kind">) => conversation.kind === "GROUP" || conversation.kind === "ROOM";

/** The person on the other side of a DIRECT conversation; a SUPPORT ticket is shown as IT, a group or class room as itself. */
export function counterpart(conversation: ChatConversation, me: string) {
  if (isGroupChat(conversation)) return { userId: "", role: conversation.kind };
  if (conversation.kind === "SUPPORT") return { userId: conversation.assigneeUserId ?? "", role: "STAFF" };
  const other = conversation.participants.find((p) => p.userId !== me);
  return { userId: other?.userId ?? "", role: other?.role ?? "" };
}

function preview(conversation: ChatConversation, me: string) {
  const { lastMessage } = conversation;
  if (!lastMessage) return isGroupChat(conversation) ? `${conversation.participants.length} thành viên` : "Chưa có tin nhắn";
  const text = lastMessage.hidden ? "Tin đã bị ẩn" : lastMessage.body || "Đã gửi một ảnh";
  if (lastMessage.senderId === me) return `Bạn: ${text}`;
  // In a group the given name (last word of a Vietnamese name) says who wrote.
  const sender = isGroupChat(conversation) ? conversation.participants.find((p) => p.userId === lastMessage.senderId)?.displayName?.trim().split(" ").pop() : "";
  return sender ? `${sender}: ${text}` : text;
}

/** Someone of the open tab who has no conversation yet: one tap starts it. */
function PersonRow({ person, onOpen }: { person: RailPerson; onOpen: (person: RailPerson) => void }) {
  const presence = usePresence(person.userId);
  return (
    <ListItemButton onClick={() => onOpen(person)} sx={{ borderRadius: `${t.radius.control}px`, gap: 1.5, px: 1, py: 1 }}>
      <ChatAvatar name={person.displayName ?? ""} role={person.role} size={48} userId={person.userId} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: "fontWeightMedium" }} variant="body1">{person.displayName}</Typography>
        <Typography color={presence.online ? "success.main" : "text.secondary"} component="p" noWrap variant="body2">{presenceLabel(presence)}</Typography>
      </Box>
    </ListItemButton>
  );
}

type Filter = "ALL" | "UNREAD" | "GROUP" | "TEACHER" | "STUDENT" | "SUPPORT";

/** Messenger-style list: search, filter pills, then one row per conversation (name, preview · time, unread dot). */
export function ChatConversationList({ conversations, me, role, selectedId, onSelect, hideFilters, header, people = [], onOpenPerson }: {
  conversations: ChatConversation[];
  me: string;
  role: "STUDENT" | "TEACHER";
  selectedId: string | null;
  onSelect: (id: string) => void;
  hideFilters?: boolean;
  /** Title row above the search box (desktop). */
  header?: ReactNode;
  /** Who the viewer may message (teachers or their students, and IT staff): the tab of their group lists them under its conversations. */
  people?: readonly RailPerson[];
  onOpenPerson?: (person: RailPerson) => void;
}) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [keyword, setKeyword] = useState("");
  const filters: [Filter, string][] = [
    ["ALL", "Tất cả"],
    ["UNREAD", "Chưa đọc"],
    ["GROUP", "Nhóm"],
    ...(role === "STUDENT" ? [["TEACHER", "Giáo viên"], ["SUPPORT", "IT"]] as [Filter, string][] : [["STUDENT", "Học sinh"], ["SUPPORT", "IT"]] as [Filter, string][]),
  ];
  const wanted = foldSearchText(keyword);
  const shown = conversations.filter((c) => {
    if (wanted && !foldSearchText(c.title).includes(wanted)) return false;
    // A class room nobody has written in yet waits in «Nhóm» (or a search), so it does not bury real conversations.
    if (c.kind === "ROOM" && !c.lastMessage && filter !== "GROUP" && !wanted) return false;
    if (filter === "ALL") return true;
    if (filter === "UNREAD") return c.unreadCount > 0;
    if (filter === "SUPPORT") return c.kind === "SUPPORT";
    if (filter === "GROUP") return isGroupChat(c);
    return c.kind === "DIRECT" && counterpart(c, me).role === filter;
  });
  // The tab of a group also lists its people who are not in a conversation yet; IT is always listed (a ticket is with the whole IT team).
  const talkedTo = new Set(conversations.filter((c) => c.kind === "DIRECT").map((c) => counterpart(c, me).userId));
  const groupRole = filter === "SUPPORT" ? "STAFF" : filter;
  const presence = useOnlinePresence();
  const isOn = (userId: string) => (presence[userId]?.online ? 1 : 0);
  const others = onOpenPerson && (filter === "TEACHER" || filter === "STUDENT" || filter === "SUPPORT")
    ? uniqueContacts(people).filter((p) => p.role === groupRole && (groupRole === "STAFF" || !talkedTo.has(p.userId))
      && (!wanted || foldSearchText(p.displayName ?? "").includes(wanted)))
      // Whoever is online comes first.
      .sort((a, b) => isOn(b.userId) - isOn(a.userId))
    : [];
  return (
    <Box component="section" aria-label="Cuộc trò chuyện" sx={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
      {header}
      <Box sx={{ px: 1.5, pt: header ? 0 : 1.5 }}>
        <InputBase
          fullWidth
          inputProps={{ "aria-label": "Tìm cuộc trò chuyện" }}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Tìm kiếm"
          startAdornment={<SearchRoundedIcon fontSize="small" sx={{ color: "text.secondary", mr: 1 }} />}
          sx={{ bgcolor: t.color.surfaceMuted, borderRadius: `${t.radius.chip}px`, minHeight: 36, px: 1.5, typography: "body2" }}
          value={keyword}
        />
      </Box>
      <Box sx={{ display: hideFilters ? "none" : "flex", gap: 0.5, overflowX: "auto", px: 1.5, py: 1.25, scrollbarWidth: "none", "& > *": { flexShrink: 0 } }}>
        {filters.map(([key, label]) => (
          <Chip
            aria-pressed={filter === key} key={key} label={label} onClick={() => setFilter(key)} variant="outlined"
            sx={filter === key ? { bgcolor: t.color.primarySofter, borderColor: "primary.main", color: "primary.main", fontWeight: "fontWeightMedium", "&:hover": { bgcolor: t.color.primarySoft } } : { bgcolor: "background.paper", borderColor: t.color.border }}
          />
        ))}
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 0.75, pb: 0.75 }}>
        {shown.length === 0 && others.length === 0 ? <Typography color="text.secondary" sx={{ p: 2 }} variant="body2">{wanted ? "Không tìm thấy cuộc trò chuyện." : "Chưa có cuộc trò chuyện nào."}</Typography> : null}
        {shown.map((c) => {
          const other = counterpart(c, me);
          const unread = c.unreadCount > 0;
          const status = c.supportStatus ? SUPPORT_STATUS[c.supportStatus] ?? c.supportStatus : "";
          return (
            <ListItemButton key={c.id} onClick={() => onSelect(c.id)} selected={c.id === selectedId} sx={{ borderRadius: `${t.radius.control}px`, gap: 1.5, px: 1, py: 1, transition: `background-color ${t.motion.duration.fast}ms`, "&.Mui-selected, &.Mui-selected:hover": { bgcolor: t.color.primarySofter } }}>
              <ChatAvatar name={c.title} role={other.role} size={48} userId={other.userId} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: unread ? "fontWeightBold" : "fontWeightMedium" }} variant="body1">{c.title}{other.role === "TEACHER" ? " · GV" : ""}</Typography>
                <Box sx={{ alignItems: "baseline", color: unread ? "text.primary" : "text.secondary", display: "flex", gap: 0.5 }}>
                  <Typography noWrap sx={{ fontWeight: unread ? "fontWeightBold" : "fontWeightRegular", minWidth: 0 }} variant="body2">{preview(c, me)}</Typography>
                </Box>
                {status ? <Typography color="text.secondary" component="p" noWrap variant="caption">{status}</Typography> : null}
              </Box>
              <Box sx={{ alignItems: "flex-end", alignSelf: "flex-start", display: "flex", flexDirection: "column", flexShrink: 0, gap: 0.5, pt: 0.5 }}>
                {c.lastMessage ? <Typography color="text.secondary" variant="caption">{formatListTimeVi(c.lastMessageAt)}</Typography> : null}
                {unread ? <Chip aria-label={`${c.unreadCount} tin chưa đọc`} color="primary" label={c.unreadCount} size="small" /> : null}
              </Box>
            </ListItemButton>
          );
        })}
        {others.length ? (
          <Typography color="text.secondary" component="h3" sx={{ pb: 0.5, pt: shown.length ? 1.5 : 0.5, px: 1, textTransform: "uppercase" }} variant="caption">
            {filter === "SUPPORT" ? `Đội IT hỗ trợ · ${others.length}` : `Chưa nhắn tin · ${others.length}`}
          </Typography>
        ) : null}
        <ChatMorePeople key={filter} people={others} render={(person) => <PersonRow key={person.userId} onOpen={onOpenPerson!} person={person} />} />
      </Box>
    </Box>
  );
}
