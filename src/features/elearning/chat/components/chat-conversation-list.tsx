import { useState } from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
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

type Filter = "ALL" | "TEACHER" | "STUDENT" | "SUPPORT";

export function ChatConversationList({ conversations, me, role, selectedId, onSelect, hideFilters }: {
  conversations: ChatConversation[];
  me: string;
  role: "STUDENT" | "TEACHER";
  selectedId: string | null;
  onSelect: (id: string) => void;
  hideFilters?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const filters: [Filter, string][] = [
    ["ALL", "Tất cả"],
    ...(role === "STUDENT" ? [["TEACHER", "Giáo viên"], ["STUDENT", "Bạn bè"]] as [Filter, string][] : [["STUDENT", "Học sinh"]] as [Filter, string][]),
    ["SUPPORT", "Hỗ trợ IT"],
  ];
  const shown = conversations.filter((c) => {
    if (filter === "ALL") return true;
    if (filter === "SUPPORT") return c.kind === "SUPPORT";
    return c.kind === "DIRECT" && counterpart(c, me).role === filter;
  });
  return (
    <Box component="section" aria-label="Cuộc trò chuyện" sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <Box sx={{ display: hideFilters ? "none" : "flex", flexWrap: "wrap", gap: 0.75, p: 1.5 }}>
        {filters.map(([key, label]) => (
          <Chip aria-pressed={filter === key} color={filter === key ? "primary" : "default"} key={key} label={label} onClick={() => setFilter(key)} variant="outlined" />
        ))}
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 0.75 }}>
        {shown.length === 0 ? <Typography color="text.secondary" sx={{ p: 2 }} variant="body2">Chưa có cuộc trò chuyện nào.</Typography> : null}
        {shown.map((c) => {
          const other = counterpart(c, me);
          return (
            <ListItemButton key={c.id} onClick={() => onSelect(c.id)} selected={c.id === selectedId} sx={{ borderRadius: `${t.radius.control}px`, gap: 1.5 }}>
              <ChatAvatar name={c.title} role={other.role} userId={other.userId} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap variant="subtitle2">{c.title}{other.role === "TEACHER" ? " · GV" : ""}</Typography>
                <Typography color={c.unreadCount ? "text.primary" : "text.secondary"} noWrap sx={{ fontWeight: c.unreadCount ? "fontWeightBold" : "fontWeightRegular" }} variant="body2">{preview(c, me)}</Typography>
                {c.supportStatus ? <Chip label={SUPPORT_STATUS[c.supportStatus] ?? c.supportStatus} size="small" /> : null}
              </Box>
              <Box sx={{ alignItems: "flex-end", display: "flex", flexDirection: "column", gap: 0.5 }}>
                <Typography color="text.secondary" variant="caption">{formatListTimeVi(c.lastMessageAt)}</Typography>
                {c.unreadCount ? <Chip aria-label={`${c.unreadCount} tin chưa đọc`} color="primary" label={c.unreadCount} size="small" /> : null}
              </Box>
            </ListItemButton>
          );
        })}
      </Box>
    </Box>
  );
}
