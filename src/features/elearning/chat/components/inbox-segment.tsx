import { useQuery } from "@tanstack/react-query";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ErgTabCount, ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";

import { CHAT_ENTRY_LABEL } from "../chat-flags";
import { chatKeys, loadUnreadCount, studentChatPortal } from "../api/chat-api";

export type InboxSegmentKey = "notes" | "messages";

/** Phone only: the dock has no room for chat, so Hộp thư switches between notices and messages. */
export function InboxSegment({ value, onChange }: { value: InboxSegmentKey; onChange: (value: InboxSegmentKey) => void }) {
  const unread = useQuery({ queryKey: chatKeys.unread, queryFn: ({ signal }) => loadUnreadCount(studentChatPortal(), signal) }).data ?? 0;
  return (
    <Tabs aria-label="Hộp thư" onChange={(_, next: InboxSegmentKey) => onChange(next)} sx={ergSegmentedTabsSx} value={value} variant="fullWidth">
      <Tab label="Thông báo" value="notes" />
      <Tab icon={unread ? <ErgTabCount count={unread} tone="error" /> : undefined} iconPosition="end" label={CHAT_ENTRY_LABEL} value="messages" />
    </Tabs>
  );
}
