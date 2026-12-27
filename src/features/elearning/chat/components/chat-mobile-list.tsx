import type { ReactNode } from "react";
import BugReportOutlinedIcon from "@mui/icons-material/BugReportOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatContact } from "../api/chat-api";
import { usePresence } from "../realtime/presence-store";
import { ChatAvatar } from "./chat-avatar";
import { uniqueContacts } from "./chat-online-panel";
import { InboxSegment } from "./inbox-segment";
import { IosPushBanner } from "./ios-push-banner";

function OnlinePerson({ contact }: { contact: ChatContact }) {
  if (!usePresence(contact.userId).online) return null;
  const name = contact.displayName ?? "";
  return (
    <Box sx={{ alignItems: "center", display: "flex", flex: "0 0 64px", flexDirection: "column", minWidth: 0 }}>
      <ChatAvatar name={name} role={contact.role} userId={contact.userId} />
      <Typography noWrap sx={{ maxWidth: "100%" }} variant="caption">{name.split(" ").slice(-2).join(" ")}</Typography>
    </Box>
  );
}

const roundSx = { bgcolor: t.color.surface };

/** Phone list screen (artifact «Mobile: Hộp thư › Tin nhắn»); `children` is the conversation list or its loading state. */
export function ChatMobileList({ children, contacts, onCompose, onGroup, onReport, onShowNotices, supportOnly = false }: {
  children: ReactNode;
  contacts: readonly ChatContact[];
  onCompose: () => void;
  onGroup: () => void;
  onReport: () => void;
  onShowNotices: () => void;
  /** Only the chat with IT: no groups, new messages or online row. */
  supportOnly?: boolean;
}) {
  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
        <Typography component="h1" noWrap sx={{ flex: 1 }} variant="h1">Hộp thư</Typography>
        {supportOnly ? <Button aria-label="Báo lỗi cho IT" onClick={onReport} size="small" startIcon={<BugReportOutlinedIcon />} variant="contained">Nhắn cho IT</Button> : <>
        {/* Icons, as on the desktop list: three labelled buttons do not fit one line of a phone. */}
        <IconButton aria-label="Báo lỗi cho IT" onClick={onReport} sx={roundSx}><BugReportOutlinedIcon fontSize="small" /></IconButton>
        <IconButton aria-label="Tạo nhóm" onClick={onGroup} sx={roundSx}><GroupAddOutlinedIcon fontSize="small" /></IconButton>
        <Button aria-label="Tin nhắn mới" onClick={onCompose} size="small" startIcon={<EditOutlinedIcon />} sx={{ flexShrink: 0 }} variant="contained">Tin mới</Button>
        </>}
      </Box>
      <InboxSegment onChange={(value) => { if (value === "notes") onShowNotices(); }} value="messages" />
      <IosPushBanner />
      {supportOnly ? null : (
        <Box aria-label="Đang hoạt động" role="group" sx={{ display: "flex", gap: 1, overflowX: "auto", py: 0.5 }}>
          {uniqueContacts(contacts).slice(0, 30).map((contact) => <OnlinePerson contact={contact} key={contact.userId} />)}
        </Box>
      )}
      {children}
    </Box>
  );
}
