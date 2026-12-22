import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadContacts, loadConversations } from "../api/chat-api";
import { ChatConversationList, counterpart } from "./chat-conversation-list";
import { ChatNewMessageDialog } from "./chat-new-message-dialog";
import { ChatOnlinePanel } from "./chat-online-panel";
import { ChatThread } from "./chat-thread";

type Role = "STUDENT" | "TEACHER";

/** Push notices link to `?conversation=<id>` (students also need `tab=messages`), so the selection lives in the URL. */
function writeConversationParam(role: Role, id: string | null) {
  const url = new URL(window.location.href);
  if (role === "STUDENT") url.searchParams.set("tab", "messages");
  if (id) url.searchParams.set("conversation", id);
  else url.searchParams.delete("conversation");
  window.history.replaceState(window.history.state, "", url);
}

export function ChatWorkspace({ role }: { role: Role }) {
  const portal = role === "STUDENT" ? "elearning" : "lms";
  const me = getAuthScope().accountId ?? "";
  const [selectedId, setSelectedId] = useState(() => new URLSearchParams(window.location.search).get("conversation"));
  const [composing, setComposing] = useState(false);
  // shortcut: first page only; page with `cursor` when someone outgrows it.
  const conversations = useQuery({ queryKey: chatKeys.conversations(), queryFn: ({ signal }) => loadConversations(portal, {}, signal) });
  const contacts = useQuery({ queryKey: chatKeys.contacts, queryFn: ({ signal }) => loadContacts(portal, signal) }).data ?? [];
  const selected = conversations.data?.find((c) => c.id === selectedId);

  const select = (id: string | null) => {
    setSelectedId(id);
    writeConversationParam(role, id);
  };

  return (
    <Box>
      <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between", mb: 2 }}>
        <Box>
          <Typography component="h1" variant="h5">Tin nhắn</Typography>
          <Typography color="text.secondary" variant="body2">
            {role === "STUDENT" ? "Nhắn riêng với giáo viên, bạn cùng lớp và bộ phận IT" : "Nhắn riêng với học sinh và bộ phận IT"}
          </Typography>
        </Box>
        <Button onClick={() => setComposing(true)} startIcon={<EditOutlinedIcon />} variant="contained">Tin nhắn mới</Button>
      </Box>
      {conversations.isError ? (
        <Alert action={<Button color="inherit" onClick={() => void conversations.refetch()} size="small" variant="text">Thử lại</Button>} severity="error" sx={{ mb: 2 }}>Không thể tải tin nhắn.</Alert>
      ) : null}
      {conversations.isLoading ? <ContentPendingSkeleton /> : (
        <Box sx={{
          bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "340px minmax(0, 1fr)", lg: "340px minmax(0, 1fr) 260px" },
          gridTemplateRows: "minmax(0, 1fr)", height: { xs: "70vh", md: "calc(100vh - 180px)" }, minHeight: 420, overflow: "hidden",
        }}>
          {/* Phones show one pane at a time. */}
          <Box sx={{ borderRight: { md: 1 }, borderColor: { md: "divider" }, display: { xs: selected ? "none" : "grid", md: "grid" }, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>
            <ChatConversationList conversations={conversations.data ?? []} me={me} onSelect={select} role={role} selectedId={selectedId} />
          </Box>
          <Box sx={{ display: { xs: selected ? "grid" : "none", md: "grid" }, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0, minWidth: 0 }}>
            {selected ? (
              <ChatThread
                classLabel={contacts.find((c) => c.userId === counterpart(selected, me).userId)?.classLabel}
                conversation={selected} key={selected.id} me={me} onBack={() => select(null)} portal={portal} role={role}
              />
            ) : (
              <Typography color="text.secondary" sx={{ alignSelf: "center", justifySelf: "center", p: 2 }} variant="body2">Chọn một cuộc trò chuyện.</Typography>
            )}
          </Box>
          <Box sx={{ borderColor: "divider", borderLeft: 1, display: { xs: "none", lg: "grid" }, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>
            <ChatOnlinePanel contacts={contacts} />
          </Box>
        </Box>
      )}
      <ChatNewMessageDialog contacts={contacts} onClose={() => setComposing(false)} onOpened={select} open={composing} portal={portal} />
    </Box>
  );
}
