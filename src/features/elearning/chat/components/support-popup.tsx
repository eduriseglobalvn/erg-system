import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import OpenInFullRoundedIcon from "@mui/icons-material/OpenInFullRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Fab from "@mui/material/Fab";
import IconButton from "@mui/material/IconButton";
import ListItemButton from "@mui/material/ListItemButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatListTimeVi } from "@/domain/formatters/format-date";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadSupportQueue, loadSupportStaff, type ChatConversation } from "../api/chat-api";
import { useInboxRealtime } from "../realtime/use-inbox-realtime";
import { AdminSupportDetail } from "./admin-support-detail";
import { requester, requesterNote } from "./admin-support-requester";
import { SUPPORT_TICKET_STATUS } from "./admin-support-status";
import { ChatAvatar } from "./chat-avatar";

// shortcut: new tickets reach staff through `inbox:me` only once they take part; poll like the full page does.
const POLL_MS = 30_000;

/**
 * IT staff answer support chats from any admin page: a round button at the bottom right opens the queue in a small
 * window. Accounts that may not read the queue get nothing. Also the admin shell's one `inbox:me` mount.
 */
export function SupportPopup({ fullPagePath }: { fullPagePath: string }) {
  const mobile = useIsMobile();
  const onFullPage = useLocation({ select: (location) => location.pathname === fullPagePath });
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState<ChatConversation | null>(null);
  const allowed = useMyAccess().canButton("admin.support", "answer");
  // Same cache as the unfiltered «Hỗ trợ» page. shortcut: first page only, like there.
  const queue = useQuery({ enabled: allowed, queryKey: chatKeys.supportQueue({}), queryFn: ({ signal }) => loadSupportQueue("lcms", {}, signal), refetchInterval: POLL_MS, retry: false });
  const staff = useQuery({ enabled: queue.isSuccess, queryKey: chatKeys.supportStaff, queryFn: ({ signal }) => loadSupportStaff("lcms", signal) }).data ?? [];
  useInboxRealtime(queue.isSuccess); // staff count as online on every admin page
  if (mobile || onFullPage || !queue.isSuccess) return null;
  const waiting = queue.data.filter((c) => c.supportStatus === "OPEN").length;
  const ticket = opened ? queue.data.find((c) => c.id === opened.id) ?? opened : null;
  const roundSx = { bgcolor: t.color.surfaceMuted };
  return (
    <Box sx={{ bottom: 24, position: "fixed", right: 24, zIndex: "speedDial" }}>
      {open ? (
        <Box
          aria-label="Hỗ trợ" component="section"
          sx={{
            bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.shell}px`, boxShadow: t.shadow.float,
            display: "flex", flexDirection: "column", height: "min(640px, calc(100vh - 128px))", mb: 1.5, overflow: "hidden", width: 440,
          }}
        >
          {ticket ? (
            <>
              <Button onClick={() => setOpened(null)} startIcon={<ArrowBackRoundedIcon />} sx={{ alignSelf: "flex-start", m: 0.5 }} variant="text">Hàng chờ</Button>
              <Box sx={{ display: "grid", flex: 1, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>
                <AdminSupportDetail key={ticket.id} onUpdated={setOpened} staff={staff} ticket={ticket} />
              </Box>
            </>
          ) : (
            <>
              <Box sx={{ alignItems: "center", display: "flex", gap: 0.75, p: 1.5, pb: 1 }}>
                <Typography component="h2" sx={{ flex: 1 }} variant="h6">Hỗ trợ</Typography>
                <Tooltip title="Mở trang Hỗ trợ"><IconButton aria-label="Mở trang Hỗ trợ" component={Link} onClick={() => setOpen(false)} size="small" sx={roundSx} to={fullPagePath}><OpenInFullRoundedIcon fontSize="small" /></IconButton></Tooltip>
              </Box>
              <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 0.75 }}>
                {queue.data.length ? queue.data.map((c) => {
                  const state = SUPPORT_TICKET_STATUS[c.supportStatus ?? ""];
                  const from = requester(c);
                  return (
                    <ListItemButton key={c.id} onClick={() => setOpened(c)} sx={{ alignItems: "flex-start", borderRadius: `${t.radius.control}px`, gap: 1.5, px: 1, py: 1 }}>
                      <ChatAvatar name={c.title} role={from?.role} size={44} userId={from?.userId ?? ""} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography noWrap variant="subtitle2">{c.title}</Typography>
                        <Typography color="text.secondary" component="p" noWrap variant="caption">{requesterNote(c)}</Typography>
                        <Typography color="text.secondary" noWrap variant="body2">{`${c.lastMessage?.body || "Đã gửi một ảnh"} · ${formatListTimeVi(c.lastMessageAt)}`}</Typography>
                      </Box>
                      {state ? <ErgStatusChip label={state.label} tone={state.tone} /> : null}
                    </ListItemButton>
                  );
                }) : <Typography color="text.secondary" sx={{ p: 2, textAlign: "center" }} variant="body2">Chưa có ai cần hỗ trợ.</Typography>}
              </Box>
            </>
          )}
        </Box>
      ) : null}
      <Tooltip placement="left" title={open ? "Đóng hỗ trợ" : "Hỗ trợ"}>
        <Fab aria-expanded={open} aria-label="Hỗ trợ" color="primary" onClick={() => setOpen((shown) => !shown)} sx={{ boxShadow: t.shadow.float, display: "flex", ml: "auto" }}>
          <Badge badgeContent={open ? 0 : waiting} color="error" max={99}>
            {open ? <CloseRoundedIcon /> : <SupportAgentRoundedIcon />}
          </Badge>
        </Fab>
      </Tooltip>
    </Box>
  );
}
