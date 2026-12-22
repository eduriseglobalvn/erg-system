import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";

import { chatKeys, loadContacts, studentChatPortal } from "../api/chat-api";
import { useOnlinePresence, usePresence } from "../realtime/presence-store";
import { ChatAvatar, presenceLabel } from "./chat-avatar";
import { uniqueContacts } from "./chat-online-panel";
import { useOpenDirect } from "./use-open-direct";

// Students only (Thảo luận), hence the fixed portal.
const useContacts = () =>
  useQuery({ queryKey: chatKeys.contacts, queryFn: ({ signal }) => loadContacts(studentChatPortal(), signal) }).data ?? [];

/** A name that opens a card with «Nhắn tin»; plain `children` for anyone the viewer may not message. */
export function ChatNameCard({ userId, onOpened, children }: { userId: string; onOpened: (conversationId: string) => void; children: ReactNode }) {
  const contact = useContacts().find((c) => c.userId === userId);
  const presence = usePresence(userId);
  const start = useOpenDirect(studentChatPortal(), onOpened);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!contact) return children;
  return (
    <>
      <Button aria-haspopup="dialog" onClick={(event) => setAnchor(event.currentTarget)} sx={{ color: "text.primary", gap: 1, minWidth: 0, p: 0.5 }} variant="text">
        {children}
      </Button>
      <Popover anchorEl={anchor} anchorOrigin={{ horizontal: "left", vertical: "bottom" }} onClose={() => setAnchor(null)} open={Boolean(anchor)}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 220, p: 2 }}>
          <Typography variant="subtitle2">{contact.displayName}</Typography>
          <Typography color="text.secondary" variant="caption">{presenceLabel(presence)}</Typography>
          <Button disabled={start.isPending} onClick={() => start.mutate(userId)} variant="outlined">Nhắn tin</Button>
        </Box>
      </Popover>
    </>
  );
}

/** «Đang hoạt động · N»: the classmates of `classId` who are online now. */
export function ChatPresenceBar({ classId, onOpened }: { classId: string; onOpened: (conversationId: string) => void }) {
  const contacts = useContacts();
  const presence = useOnlinePresence();
  const online = uniqueContacts(contacts.filter((c) => c.role === "STUDENT" && c.academicClassId === classId))
    .filter((c) => presence[c.userId]?.online);
  return (
    <Box component="section" aria-label="Đang hoạt động" sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
      <Typography component="h2" variant="subtitle2">{`Đang hoạt động · ${online.length}`}</Typography>
      {online.map((contact) => (
        <ChatNameCard key={contact.userId} onOpened={onOpened} userId={contact.userId}>
          <ChatAvatar name={contact.displayName ?? ""} role={contact.role} userId={contact.userId} />
          <Typography component="span" variant="body2">{contact.displayName}</Typography>
        </ChatNameCard>
      ))}
    </Box>
  );
}
