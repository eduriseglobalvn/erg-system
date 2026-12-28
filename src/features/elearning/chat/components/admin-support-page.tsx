import { useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ListItemButton from "@mui/material/ListItemButton";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgErrorState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatListTimeVi } from "@/domain/formatters/format-date";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadReports, loadSupportQueue, loadSupportStaff, type ChatConversation } from "../api/chat-api";
import { AdminReportDetail } from "./admin-report-detail";
import { reportPersonLine } from "./admin-report-person";
import { AdminSupportDetail } from "./admin-support-detail";
import { AdminSupportMembers } from "./admin-support-members";
import { requester, requesterNote } from "./admin-support-requester";
import { ChatAvatar } from "./chat-avatar";
import { AdminChatLocks } from "./chat-peer-locks";
import { SUPPORT_TICKET_STATUS } from "./admin-support-status";

// shortcut: nothing pushes new tickets or reports to staff; poll until a support topic exists.
const POLL_MS = 30_000;
const ALL = "ALL";

type SupportTab = "tickets" | "reports" | "locks" | "members";

/** Admin/IT «Hỗ trợ»: the bug report queue, the reported messages, the chat locks and the IT list. */
export function AdminSupportPage() {
  const [tab, setTab] = useState<SupportTab>("tickets");
  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ErgPageHeader description="Báo lỗi gửi cho IT, tin nhắn bị báo cáo, khoá chat giữa học sinh và danh sách IT hỗ trợ." title="Hỗ trợ" />
      <Tabs onChange={(_, next: SupportTab) => setTab(next)} sx={{ ...ergChipTabsSx, mb: 2 }} value={tab}>
        <Tab label="Báo lỗi" value="tickets" />
        <Tab label="Tin bị báo cáo" value="reports" />
        <Tab label="Khoá chat" value="locks" />
        <Tab label="IT hỗ trợ" value="members" />
      </Tabs>
      {tab === "tickets" ? <TicketsTab /> : tab === "reports" ? <ReportsTab /> : tab === "locks" ? <AdminChatLocks /> : <AdminSupportMembers />}
    </Box>
  );
}

function TicketsTab() {
  const [status, setStatus] = useState(ALL);
  const [sender, setSender] = useState(ALL);
  const [assignee, setAssignee] = useState(ALL);
  // Push notices link to `?conversation=<id>`.
  const [selectedId, setSelectedId] = useState(() => new URLSearchParams(window.location.search).get("conversation"));
  // Kept so an open ticket stays open after a change moves it out of the filter.
  const [opened, setOpened] = useState<ChatConversation | null>(null);
  const filter = { ...(status === ALL ? {} : { status }), ...(assignee === ALL ? {} : { assigneeUserId: assignee }) };
  // shortcut: first page only; page with `cursor` when the queue outgrows it.
  const queue = useQuery({ queryKey: chatKeys.supportQueue(filter), queryFn: ({ signal }) => loadSupportQueue("lcms", filter, signal), refetchInterval: POLL_MS, placeholderData: keepPreviousData });
  const staff = useQuery({ queryKey: chatKeys.supportStaff, queryFn: ({ signal }) => loadSupportStaff("lcms", signal) }).data ?? [];
  // shortcut: the sender filter only covers the loaded page; the API cannot filter by it.
  const tickets = (queue.data ?? []).filter((c) => sender === ALL || c.participants.some((p) => p.role === sender));
  const found = queue.data?.find((c) => c.id === selectedId);
  // Also remembers a ticket opened from a link, which no click has stored.
  if (found && opened?.id !== found.id) setOpened(found);
  const selected = found ?? (opened?.id === selectedId ? opened : null);
  const select = (ticket: ChatConversation | null) => { setSelectedId(ticket?.id ?? null); setOpened(ticket); };

  const selectSx = { width: { sm: 200 } };
  return (
    <>
      {/* Phones show one pane at a time: the filters belong to the list. */}
      <Box sx={{ display: { xs: selected ? "none" : "grid", sm: "flex" }, flexWrap: "wrap", gap: { xs: 1.5, sm: 1 }, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", mb: 2 }}>
        <ErgSelect
          label="Trạng thái" onChange={(event) => setStatus(String(event.target.value))} size="small" sx={selectSx} value={status}
          options={[{ label: "Tất cả", value: ALL }, ...Object.entries(SUPPORT_TICKET_STATUS).map(([value, { label }]) => ({ label, value }))]}
        />
        <ErgSelect
          label="Người gửi" onChange={(event) => setSender(String(event.target.value))} size="small" sx={selectSx} value={sender}
          options={[{ label: "Tất cả", value: ALL }, { label: "Học sinh", value: "STUDENT" }, { label: "Giáo viên", value: "TEACHER" }]}
        />
        <ErgSelect
          label="Người xử lý" onChange={(event) => setAssignee(String(event.target.value))} size="small" sx={selectSx} value={assignee}
          options={[{ label: "Tất cả", value: ALL }, ...staff.map((s) => ({ label: s.displayName, value: s.userId }))]}
        />
      </Box>
      <MasterDetail
        detail={selected ? <AdminSupportDetail key={selected.id} onUpdated={setOpened} staff={staff} ticket={selected} /> : null}
        empty="Chưa có báo lỗi nào."
        error={queue.isError}
        hint="Chọn một báo lỗi."
        items={tickets.map((c) => {
          const state = SUPPORT_TICKET_STATUS[c.supportStatus ?? ""];
          const from = requester(c);
          return {
            id: c.id,
            avatar: <ChatAvatar name={c.title} role={from?.role} size={48} userId={from?.userId ?? ""} />,
            meta: requesterNote(c),
            title: c.title,
            text: c.lastMessage?.body || "Đã gửi một ảnh",
            time: c.lastMessageAt,
            chip: state ? <ErgStatusChip label={state.label} tone={state.tone} /> : null,
            open: () => select(c),
          };
        })}
        loading={queue.isLoading}
        onBack={() => select(null)}
        onRetry={() => void queue.refetch()}
        selectedId={selectedId}
      />
    </>
  );
}

function ReportsTab() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const reports = useQuery({ queryKey: chatKeys.reports, queryFn: ({ signal }) => loadReports("lcms", true, signal), refetchInterval: POLL_MS });
  return (
    <MasterDetail
      detail={selectedId ? <AdminReportDetail key={selectedId} onResolved={() => setSelectedId(null)} reportId={selectedId} /> : null}
      empty="Không có tin nào cần xử lý."
      error={reports.isError}
      hint="Chọn một tin bị báo cáo."
      items={(reports.data ?? []).map((r) => ({
        id: r.id,
        title: r.reason,
        meta: reportPersonLine(r.sender),
        text: r.message.body || "Đã gửi một ảnh",
        time: r.createdAt,
        open: () => setSelectedId(r.id),
      }))}
      loading={reports.isLoading}
      onBack={() => setSelectedId(null)}
      onRetry={() => void reports.refetch()}
      selectedId={selectedId}
    />
  );
}

// Same two cards as the chat workspace.
const paneSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px` };

type Item = { id: string; title: string; text: string; time: string; chip?: ReactNode; avatar?: ReactNode; meta?: string; open: () => void };

function MasterDetail({ items, detail, selectedId, loading, error, empty, hint, onBack, onRetry }: {
  items: Item[];
  detail: ReactNode;
  selectedId: string | null;
  loading: boolean;
  error: boolean;
  empty: string;
  hint: string;
  onBack: () => void;
  onRetry: () => void;
}) {
  if (loading) return <ContentPendingSkeleton />;
  if (error && !items.length && !detail) {
    return <ErgErrorState action={<Button onClick={onRetry} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách" />;
  }
  if (!items.length && !detail) return <ErgEmptyState title={empty} />;
  return (
    <Box sx={{
      display: "grid", gap: 1.5,
      gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "360px minmax(0, 1fr)" }, gridTemplateRows: "minmax(0, 1fr)",
      height: { xs: "75vh", md: "calc(100vh - 250px)" }, minHeight: 480,
    }}>
      {/* Phones show one pane at a time. */}
      <Box sx={{ ...paneSx, display: { xs: detail ? "none" : "block", md: "block" }, minHeight: 0, overflowY: "auto", p: 0.75 }}>
        {items.map((item) => (
          <ListItemButton key={item.id} onClick={item.open} selected={item.id === selectedId} sx={{ alignItems: "flex-start", borderRadius: `${t.radius.control}px`, gap: 1.5, px: 1, py: 1 }}>
            {item.avatar}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap variant="subtitle2">{item.title}</Typography>
              {item.meta ? <Typography color="text.secondary" component="p" noWrap variant="caption">{item.meta}</Typography> : null}
              <Box sx={{ alignItems: "baseline", color: "text.secondary", display: "flex", gap: 0.5 }}>
                <Typography noWrap sx={{ minWidth: 0 }} variant="body2">{item.text}</Typography>
                <Typography sx={{ flexShrink: 0 }} variant="caption">{`· ${formatListTimeVi(item.time)}`}</Typography>
              </Box>
              {item.chip}
            </Box>
          </ListItemButton>
        ))}
      </Box>
      <Box sx={{ ...paneSx, display: { xs: detail ? "flex" : "none", md: "flex" }, flexDirection: "column", minHeight: 0, minWidth: 0, overflow: "hidden" }}>
        {detail ? (
          <>
            <Button onClick={onBack} sx={{ alignSelf: "flex-start", display: { md: "none" } }} variant="text">Quay lại danh sách</Button>
            <Box sx={{ display: "grid", flex: 1, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>{detail}</Box>
          </>
        ) : (
          <Typography color="text.secondary" sx={{ m: "auto", p: 2 }} variant="body2">{hint}</Typography>
        )}
      </Box>
    </Box>
  );
}
