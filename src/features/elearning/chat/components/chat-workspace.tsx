import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import BugReportOutlinedIcon from "@mui/icons-material/BugReportOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

import { ErgDialog } from "@/components/erg-mui/erg-overlays";

import { useIsMobile } from "@/hooks/use-mobile";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { CHAT_ENTRY_LABEL, CHAT_MESSAGING_ENABLED } from "../chat-flags";
import { chatKeys, loadContacts, loadConversations, loadSupportStaff, studentChatPortal } from "../api/chat-api";
import { BugReportDialog } from "./bug-report-dialog";
import { ChatConversationList, counterpart, isGroupChat } from "./chat-conversation-list";
import { ChatGroupDialog } from "./chat-group-dialog";
import { ChatGroupInfo } from "./chat-group-info";
import { ChatMobileList } from "./chat-mobile-list";
import { ChatMobileThread } from "./chat-mobile-thread";
import { ChatNewMessageDialog } from "./chat-new-message-dialog";
import { ChatOnlinePanel, ChatProfileCard, type RailPerson } from "./chat-online-panel";
import { chatBrandGradient, chatSoftGradient } from "./chat-styles";
import { ChatThread } from "./chat-thread";
import { useOpenDirect } from "./use-open-direct";
import { writeConversationParam, type ChatRole } from "./conversation-param";

type Props = {
  role: ChatRole;
  /** Where the phone segment «Thông báo» goes (students only). */
  onShowNotices?: () => void;
  /** Teachers: only this class's students; support tickets stay. */
  classId?: string;
  /** Extra control beside the header buttons. */
  filter?: ReactNode;
  /** Staff page: title and buttons go to the page heading, and the panes join into one card. */
  frame?: (parts: { body: ReactNode; onCreateGroup?: () => void; onNewMessage?: () => void; onReport: () => void; unread: number }) => ReactNode;
};

export function ChatWorkspace({ role, onShowNotices, classId, filter, frame }: Props) {
  const mobile = useIsMobile();
  // Only the chat with IT: no people, groups or rooms.
  const supportOnly = !CHAT_MESSAGING_ENABLED;
  const [reporting, setReporting] = useState(false);
  const portal: GraphQlPortal = role === "STUDENT" ? studentChatPortal() : "lms";
  const me = getAuthScope().accountId ?? "";
  const [selectedId, setSelectedId] = useState(() => new URLSearchParams(window.location.search).get("conversation"));
  const [composing, setComposing] = useState(false);
  const [infoOpen, setInfoOpen] = useState(true);
  const [grouping, setGrouping] = useState<"create" | "add" | null>(null);
  // Below `lg` there is no side panel: a group shows its members in a dialog instead.
  const hasPanel = useMediaQuery(useTheme().breakpoints.up("lg"));
  const [membersOpen, setMembersOpen] = useState(false);
  // shortcut: first page only; page with `cursor` when someone outgrows it.
  const conversations = useQuery({ queryKey: chatKeys.conversations(), queryFn: ({ signal }) => loadConversations(portal, {}, signal) });
  const contacts = useQuery({ queryKey: chatKeys.contacts, queryFn: ({ signal }) => loadContacts(portal, signal), enabled: !supportOnly }).data ?? [];
  // The «IT hỗ trợ» group; someone who also teaches stays under «Giáo viên» as well. An older backend refuses the list.
  const staff = useQuery({ queryKey: chatKeys.supportStaff, queryFn: ({ signal }) => loadSupportStaff(portal, signal), enabled: !supportOnly, retry: false }).data ?? [];
  const selected = conversations.data?.find((c) => c.id === selectedId);
  // Students never message each other in private (the server refuses it); `contacts` still names their classmates.
  const reachable = role === "STUDENT" ? contacts.filter((c) => c.role !== "STUDENT") : contacts;
  const classContacts = classId ? reachable.filter((c) => c.academicClassId === classId) : reachable;
  const listed = (conversations.data ?? []).filter((c) => !supportOnly || c.kind === "SUPPORT").filter((c) =>
    !classId || c.kind !== "DIRECT" || classContacts.some((person) => person.userId === counterpart(c, me).userId));

  const select = (id: string | null) => {
    setSelectedId(id);
    writeConversationParam(role, id);
  };

  const openDirect = useOpenDirect(portal, select);
  const rail: RailPerson[] = [...classContacts, ...staff.filter((s) => s.userId !== me).map((s) => ({ ...s, role: "STAFF" }))];
  // IT is reached through the support chat: the ticket still open, or a new report.
  const openPerson = (person: RailPerson) => {
    if (person.role !== "STAFF") return openDirect.mutate(person.userId);
    const ticket = conversations.data?.find((c) => c.kind === "SUPPORT" && c.supportStatus !== "DONE" && c.participants.some((p) => p.userId === me && p.role !== "STAFF"));
    if (ticket) select(ticket.id);
    else setReporting(true);
  };

  const showNotices = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "announcements");
    url.searchParams.delete("conversation");
    window.history.replaceState(window.history.state, "", url);
    onShowNotices?.();
  };
  const loadError = conversations.isError ? (
    <Alert action={<Button color="inherit" onClick={() => void conversations.refetch()} size="small" variant="text">Thử lại</Button>} severity="error" sx={{ mb: 2 }}>Không thể tải tin nhắn.</Alert>
  ) : null;
  const cardSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, overflow: "hidden" };
  const paneSx = frame ? { overflow: "hidden" } : cardSx;
  const joinedSx = frame ? { borderLeft: `1px solid ${t.color.divider}` } : {};
  const ROLE_NOTE: Record<string, string> = { STAFF: "Bộ phận IT của ERG", STUDENT: "Học sinh", TEACHER: "Giáo viên" };
  const groupInfo = selected && isGroupChat(selected) ? (
    <ChatGroupInfo conversation={selected} me={me} onAdd={() => setGrouping("add")} onLeft={() => { setMembersOpen(false); select(null); }} portal={portal} />
  ) : null;
  const profileNote = selected ? [ROLE_NOTE[counterpart(selected, me).role], contacts.find((c) => c.userId === counterpart(selected, me).userId)?.classLabel].filter(Boolean).join(" · ") : "";
  const roundSx = { bgcolor: t.color.surfaceMuted };
  // Messenger keeps the title and the two actions on top of the list; phones have their own header.
  const listHeader = frame ? (filter && !supportOnly ? <Box sx={{ p: 1.5 }}>{filter}</Box> : undefined) : (
    <Box sx={{ p: 1.5, pb: 1.25 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 0.75 }}>
        <Typography component="h1" sx={{ flex: 1 }} variant="h5">{CHAT_ENTRY_LABEL}</Typography>
        <Tooltip title="Báo lỗi cho IT"><IconButton aria-label="Báo lỗi cho IT" onClick={() => setReporting(true)} sx={roundSx}><BugReportOutlinedIcon fontSize="small" /></IconButton></Tooltip>
        {supportOnly ? null : <>
        {role === "TEACHER" ? <Tooltip title="Tạo nhóm"><IconButton aria-label="Tạo nhóm" onClick={() => setGrouping("create")} sx={roundSx}><GroupAddOutlinedIcon fontSize="small" /></IconButton></Tooltip> : null}
        <Tooltip title="Tin nhắn mới"><IconButton aria-label="Tin nhắn mới" onClick={() => setComposing(true)} sx={roundSx}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
        </>}
      </Box>
      {filter && !supportOnly ? <Box sx={{ pt: 1.25 }}>{filter}</Box> : null}
    </Box>
  );
  const list = (wide: boolean) => <ChatConversationList conversations={listed} header={wide ? listHeader : undefined} hideFilters={supportOnly} me={me} onOpenPerson={openPerson} onSelect={select} people={rail} role={role} selectedId={selectedId} />;
  const thread = selected ? {
    classLabel: contacts.find((c) => c.userId === counterpart(selected, me).userId)?.classLabel,
    conversation: selected, me, onBack: () => select(null), onToggleInfo: supportOnly ? undefined : () => (hasPanel ? setInfoOpen((open) => !open) : setMembersOpen(true)), portal, role,
  } : null;
  const dialogs = (
    <>
      <ChatNewMessageDialog contacts={classContacts} onClose={() => setComposing(false)} onOpened={select} open={composing} portal={portal} />
      <ChatGroupDialog contacts={classContacts} group={grouping === "add" ? selected : undefined} onClose={() => setGrouping(null)} onOpened={select} open={grouping !== null} portal={portal} />
      <ErgDialog maxWidth="xs" onClose={() => setMembersOpen(false)} open={membersOpen && !hasPanel && groupInfo !== null} title="Thông tin nhóm">{groupInfo}</ErgDialog>
      <BugReportDialog mobile={mobile} onClose={() => setReporting(false)} onOpened={select} open={reporting} portal={portal} />
    </>
  );

  // The phone thread is full screen for every role: inside the page, the shell bars left it a short, narrow box.
  const mobileThread = mobile && thread ? <ChatMobileThread key={thread.conversation.id} {...thread} /> : null;

  if (mobile && role === "STUDENT") {
    return (
      <>
        <ChatMobileList contacts={reachable} supportOnly={supportOnly} onOpenPerson={openPerson} onCompose={() => setComposing(true)} onReport={() => setReporting(true)} onShowNotices={showNotices}>
          {loadError}
          {conversations.isLoading ? <ContentPendingSkeleton /> : (
            <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px` }}>{list(false)}</Box>
          )}
        </ChatMobileList>
        {mobileThread}
        {dialogs}
      </>
    );
  }

  const body = (
    <Box>
      {loadError}
      {conversations.isLoading ? <ContentPendingSkeleton /> : (
        <Box sx={{
          ...(frame ? cardSx : {}), display: "grid", gap: frame ? 0 : 1.5,
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "340px minmax(0, 1fr)", lg: infoOpen && !supportOnly ? "300px minmax(0, 1fr) 260px" : "360px minmax(0, 1fr)", xl: infoOpen && !supportOnly ? "360px minmax(0, 1fr) 300px" : "360px minmax(0, 1fr)" },
          gridTemplateRows: "minmax(0, 1fr)", height: { xs: "75vh", md: `calc(100vh - ${frame ? 190 : 168}px)` }, minHeight: 420,
        }}>
          {/* Phones show the list; the thread opens over the page. */}
          <Box sx={{ ...paneSx, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>
            {list(true)}
          </Box>
          <Box sx={{ ...paneSx, ...joinedSx, display: { xs: "none", md: "grid" }, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0, minWidth: 0 }}>
            {thread && !mobile ? (
              <ChatThread key={thread.conversation.id} {...thread} />
            ) : (
              <Box sx={{ alignItems: "center", background: chatSoftGradient, color: "text.secondary", display: "flex", flexDirection: "column", gap: 1, justifyContent: "center", p: 2, textAlign: "center" }}>
                <Box sx={{ alignItems: "center", background: chatBrandGradient, borderRadius: "50%", color: "common.white", display: "flex", height: 72, justifyContent: "center", mb: 1, width: 72 }}><ForumOutlinedIcon fontSize="large" /></Box>
                <Typography color="text.primary" variant="subtitle1">{supportOnly ? "Cần IT hỗ trợ?" : "Chọn một đoạn chat"}</Typography>
                <Typography variant="body2">{supportOnly ? "Mô tả lỗi hoặc điều cần giúp, bộ phận IT của ERG sẽ trả lời ở đây." : "Bấm vào một người ở danh sách bên trái hoặc ở cột Đang hoạt động để nhắn tin."}</Typography>
                {supportOnly ? <Button onClick={() => setReporting(true)} startIcon={<BugReportOutlinedIcon />} variant="contained">Nhắn cho IT</Button> : null}
              </Box>
            )}
          </Box>
          <Box sx={{ ...paneSx, ...joinedSx, display: { xs: "none", lg: infoOpen && !supportOnly ? "grid" : "none" }, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>
            <ChatOnlinePanel
              contacts={rail} onOpen={openPerson}
              profile={groupInfo ?? (selected ? <ChatProfileCard name={selected.title} note={profileNote} role={counterpart(selected, me).role} userId={counterpart(selected, me).userId} /> : null)}
            />
          </Box>
        </Box>
      )}
      {mobileThread}
      {dialogs}
    </Box>
  );
  return frame ? frame({
    body,
    onCreateGroup: supportOnly || role !== "TEACHER" ? undefined : () => setGrouping("create"),
    onNewMessage: supportOnly ? undefined : () => setComposing(true),
    onReport: () => setReporting(true),
    unread: listed.reduce((sum, item) => sum + item.unreadCount, 0),
  }) : body;
}
