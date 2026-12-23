import { useState, type ReactNode } from "react";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import InputBase from "@mui/material/InputBase";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";

import { formatListTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatConversation } from "../api/chat-api";
import { ChatAvatar } from "./chat-avatar";

export const SUPPORT_STATUS: Record<string, string> = { OPEN: "Đã gửi", IN_PROGRESS: "Đang xử lý", DONE: "Đã xong" };

/** The person on the other side of a DIRECT conversation; a SUPPORT ticket is shown as IT. */
export function counterpart(conversation: ChatConversation, me: string) {
  if (conversation.kind === "SUPPORT") return { userId: conversation.assigneeUserId ?? "", role: "STAFF" };
  const other = conversation.participants.find((p) => p.userId !== me);
  return { userId: other?.userId ?? "", role: other?.role ?? "" };
}

function preview({ lastMessage }: ChatConversation, me: string) {
  if (!lastMessage) return "Chưa có tin nhắn";
  const text = lastMessage.body || "Đã gửi một ảnh";
  return lastMessage.senderId === me ? `Bạn: ${text}` : text;
}

type Filter = "ALL" | "UNREAD" | "TEACHER" | "STUDENT" | "SUPPORT";

/** Messenger-style list: search, filter pills, then one row per conversation (name, preview · time, unread dot). */
export function ChatConversationList({ conversations, me, role, selectedId, onSelect, hideFilters, header }: {
  conversations: ChatConversation[];
  me: string;
  role: "STUDENT" | "TEACHER";
  selectedId: string | null;
  onSelect: (id: string) => void;
  hideFilters?: boolean;
  /** Title row above the search box (desktop). */
  header?: ReactNode;
}) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [keyword, setKeyword] = useState("");
  const filters: [Filter, string][] = [
    ["ALL", "Tất cả"],
    ["UNREAD", "Chưa đọc"],
    ...(role === "STUDENT" ? [["TEACHER", "Giáo viên"], ["STUDENT", "Bạn bè"]] as [Filter, string][] : [["STUDENT", "Học sinh"]] as [Filter, string][]),
    ["SUPPORT", "Hỗ trợ IT"],
  ];
  const wanted = keyword.trim().toLocaleLowerCase("vi");
  const shown = conversations.filter((c) => {
    if (wanted && !c.title.toLocaleLowerCase("vi").includes(wanted)) return false;
    if (filter === "ALL") return true;
    if (filter === "UNREAD") return c.unreadCount > 0;
    if (filter === "SUPPORT") return c.kind === "SUPPORT";
    return c.kind === "DIRECT" && counterpart(c, me).role === filter;
  });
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
      <Box sx={{ display: hideFilters ? "none" : "flex", flexWrap: "wrap", gap: 0.75, px: 1.5, py: 1.25 }}>
        {filters.map(([key, label]) => (
          <Chip
            aria-pressed={filter === key} key={key} label={label} onClick={() => setFilter(key)} variant="filled"
            sx={filter === key ? { bgcolor: t.color.primarySofter, color: "primary.main", fontWeight: "fontWeightMedium", "&:hover": { bgcolor: t.color.primarySoft } } : { bgcolor: "transparent" }}
          />
        ))}
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 0.75, pb: 0.75 }}>
        {shown.length === 0 ? <Typography color="text.secondary" sx={{ p: 2 }} variant="body2">{wanted ? "Không tìm thấy cuộc trò chuyện." : "Chưa có cuộc trò chuyện nào."}</Typography> : null}
        {shown.map((c) => {
          const other = counterpart(c, me);
          const unread = c.unreadCount > 0;
          const status = c.supportStatus ? SUPPORT_STATUS[c.supportStatus] ?? c.supportStatus : "";
          return (
            <ListItemButton key={c.id} onClick={() => onSelect(c.id)} selected={c.id === selectedId} sx={{ borderRadius: `${t.radius.control}px`, gap: 1.5, px: 1, py: 1 }}>
              <ChatAvatar name={c.title} role={other.role} size={48} userId={other.userId} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: unread ? "fontWeightBold" : "fontWeightMedium" }} variant="body1">{c.title}{other.role === "TEACHER" ? " · GV" : ""}</Typography>
                <Box sx={{ alignItems: "baseline", color: unread ? "text.primary" : "text.secondary", display: "flex", gap: 0.5 }}>
                  <Typography noWrap sx={{ fontWeight: unread ? "fontWeightBold" : "fontWeightRegular", minWidth: 0 }} variant="body2">{preview(c, me)}</Typography>
                  <Typography sx={{ flexShrink: 0 }} variant="caption">{`· ${formatListTimeVi(c.lastMessageAt)}`}</Typography>
                </Box>
                {status ? <Typography color="text.secondary" component="p" noWrap variant="caption">{status}</Typography> : null}
              </Box>
              {unread ? <Chip aria-label={`${c.unreadCount} tin chưa đọc`} color="primary" label={c.unreadCount} size="small" /> : null}
            </ListItemButton>
          );
        })}
      </Box>
    </Box>
  );
}
