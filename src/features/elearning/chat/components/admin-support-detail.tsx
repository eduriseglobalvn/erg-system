import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { useIsMobile } from "@/hooks/use-mobile";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

import { chatKeys, loadMessages, loadSupportContext, updateSupport, type ChatConversation, type ChatSupportStaff } from "../api/chat-api";
import { usePresence } from "../realtime/presence-store";
import { refreshQuery, refreshSoon } from "../realtime/refresh-query";
import { useChatConversation } from "../realtime/use-chat-conversation";
import { useMarkRead } from "../realtime/use-mark-read";
import { AdminSupportMessage } from "./admin-support-message";
import { requester, requesterNote } from "./admin-support-requester";
import { SUPPORT_TICKET_STATUS } from "./admin-support-status";
import { ChatAvatar, presenceLabel } from "./chat-avatar";
import { ChatComposer } from "./chat-composer";
import { useScrollToNewest } from "./use-scroll-to-newest";

const CONTEXT_LABELS = { path: "Trang", screen: "Màn hình", userAgent: "Trình duyệt", appVersion: "Bản app" };
const UNASSIGNED = "NONE";

/** One bug report: status, handler, the sender's device and the thread with them. Remount per ticket (`key`). */
export function AdminSupportDetail({ ticket, staff, onUpdated }: {
  ticket: ChatConversation;
  staff: ChatSupportStaff[];
  onUpdated: (ticket: ChatConversation) => void;
}) {
  const { id } = ticket;
  const queryClient = useQueryClient();
  const mobile = useIsMobile();
  const me = getAuthScope().accountId ?? "";
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  // shortcut: only the latest page; older history needs its own "load older" state (not this cache) when threads outgrow it.
  const messages = useQuery({ queryKey: chatKeys.messages(id), queryFn: ({ signal }) => loadMessages("lcms", id, {}, signal) });
  const context = useQuery({ queryKey: ["chat", "supportContext", id], queryFn: ({ signal }) => loadSupportContext("lcms", id, signal) }).data;
  const { sendTyping } = useChatConversation(id);
  const last = messages.data?.[messages.data.length - 1];
  const scroller = useScrollToNewest(last?.id, context ? 1 : 0);
  // Only a participant has a read position; staff become one with their first reply.
  useMarkRead("lcms", id, ticket.participants.some((p) => p.userId === me) && last && last.senderId !== me ? last.id : null);

  const update = useMutation({
    mutationFn: (change: { status?: string; assigneeUserId?: string }) => updateSupport("lcms", { conversationId: id, ...change }),
    onSuccess: (updated) => {
      onUpdated(updated);
      refreshQuery(queryClient, ["chat", "support"]);
    },
  });
  const status = SUPPORT_TICKET_STATUS[ticket.supportStatus ?? ""];
  const from = requester(ticket);
  const presence = usePresence(from?.userId ?? "");
  const assignee = ticket.assigneeUserId ?? UNASSIGNED;
  const handlers = [{ label: "Chưa giao", value: UNASSIGNED }, ...staff.map((s) => ({ label: s.displayName, value: s.userId }))];
  // The current handler needs an option until the staff list arrives, and after they left it.
  if (!handlers.some((h) => h.value === assignee)) handlers.push({ label: staff.length ? "Không còn trong IT hỗ trợ" : "Đang tải…", value: assignee });

  return (
    <Box component="section" aria-label="Chi tiết báo lỗi" sx={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
      <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1.5, px: 2, py: 1.5 }}>
        <ChatAvatar name={ticket.title} role={from?.role} userId={from?.userId ?? ""} />
        <Box sx={{ flex: "1 1 180px", minWidth: 0 }}>
          <Typography component="h2" noWrap variant="subtitle1">{ticket.title}</Typography>
          <Typography color="text.secondary" component="p" noWrap variant="caption">{requesterNote(ticket)}</Typography>
          <Typography color="text.secondary" component="p" noWrap variant="caption">{["Chat hỗ trợ IT", presenceLabel(presence)].filter(Boolean).join(" · ")}</Typography>
        </Box>
        {status ? <ErgStatusChip label={status.label} tone={status.tone} /> : null}
        <ErgSelect
          disabled={update.isPending}
          label="Người xử lý của báo lỗi"
          onChange={(event) => {
            const value = String(event.target.value);
            update.mutate({ assigneeUserId: value === UNASSIGNED ? "" : value });
          }}
          options={handlers}
          size="small"
          sx={{ flex: "1 1 150px", maxWidth: 220, minWidth: 0 }}
          value={assignee}
        />
        <Button disabled={update.isPending} onClick={(event) => setMenu(event.currentTarget)} variant="contained">Đổi trạng thái</Button>
        <Menu anchorEl={menu} onClose={() => setMenu(null)} open={Boolean(menu)}>
          {Object.entries(SUPPORT_TICKET_STATUS).map(([value, { label }]) => (
            <MenuItem key={value} onClick={() => { setMenu(null); update.mutate({ status: value }); }} selected={value === ticket.supportStatus}>{label}</MenuItem>
          ))}
        </Menu>
      </Box>
      {context ? (
        <Box component="details" open={!mobile} sx={{ borderBottom: 1, borderColor: "divider", color: "text.secondary", overflowWrap: "anywhere", px: 2, py: 1 }}>
          <Typography component="summary" sx={{ cursor: "pointer" }} variant="caption">Thông tin thiết bị</Typography>
          {Object.entries(CONTEXT_LABELS).map(([key, label]) => (
            <Typography component="p" key={key} variant="caption">{`${label}: ${String(context[key] || "không rõ")}`}</Typography>
          ))}
        </Box>
      ) : null}
      <Box ref={scroller} sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 1, minHeight: 0, overflowY: "auto", px: 2, py: 1.5 }}>
        {messages.isLoading ? <ContentPendingSkeleton /> : null}
        {messages.isError ? <Typography color="error" role="alert" variant="body2">Không tải được tin nhắn.</Typography> : null}
        {messages.data?.map((message) => {
          const sender = ticket.participants.find((p) => p.userId === message.senderId);
          return (
            <AdminSupportMessage
              key={message.id} label={sender?.displayName ?? "Nhân viên hỗ trợ"} message={message}
              mine={message.senderId === me || sender?.role === "STAFF"}
            />
          );
        })}
      </Box>
      <ChatComposer
        conversationId={id} onSent={() => refreshSoon(queryClient, ["chat", "support"])} onTyping={sendTyping}
        portal="lcms" readOnly={ticket.readOnly}
      />
    </Box>
  );
}
