import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import type { ReactNode } from "react";

import type { ChatContact } from "../api/chat-api";
import { useOnlinePresence, usePresence } from "../realtime/presence-store";
import { ChatAvatar, presenceLabel } from "./chat-avatar";

const GROUPS = [["TEACHER", "Giáo viên"], ["STUDENT", "Bạn cùng lớp"], ["STAFF", "IT"]] as const;

/** A teacher of several classes is listed once per class. */
export function uniqueContacts(contacts: readonly ChatContact[]) {
  return [...new Map(contacts.map((c) => [c.userId, c])).values()];
}

function ContactRow({ contact, onOpen }: { contact: ChatContact; onOpen?: (userId: string) => void }) {
  const presence = usePresence(contact.userId);
  return (
    <ButtonBase disabled={!onOpen} onClick={() => onOpen?.(contact.userId)} sx={{ alignItems: "center", borderRadius: 1, display: "flex", gap: 1.25, justifyContent: "flex-start", px: 0.75, py: 0.75, textAlign: "left", width: "100%", "&:hover": { bgcolor: "action.hover" } }}>
      <ChatAvatar name={contact.displayName ?? ""} role={contact.role} userId={contact.userId} />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{contact.displayName}</Typography>
        <Typography color="text.secondary" component="p" variant="caption">{presenceLabel(presence)}</Typography>
      </Box>
    </ButtonBase>
  );
}

/** Who the open conversation is with: large avatar, name, a line about them and their presence. */
export function ChatProfileCard({ userId, name, role, note }: { userId: string; name: string; role?: string; note?: string }) {
  const presence = usePresence(userId);
  return (
    <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexDirection: "column", gap: 0.25, mb: 1.5, pb: 2, pt: 1.5, textAlign: "center" }}>
      <ChatAvatar name={name} role={role} size={72} userId={userId} />
      <Typography sx={{ pt: 1 }} variant="subtitle1">{name}</Typography>
      {note ? <Typography color="text.secondary" variant="body2">{note}</Typography> : null}
      {userId ? <Typography color="text.secondary" variant="caption">{presenceLabel(presence)}</Typography> : null}
    </Box>
  );
}

/** `onOpen` makes each person a button that opens the chat with them; `profile` sits above the list. */
export function ChatOnlinePanel({ contacts, onOpen, profile }: { contacts: readonly ChatContact[]; onOpen?: (userId: string) => void; profile?: ReactNode }) {
  const online = useOnlinePresence();
  const isOn = (c: ChatContact) => (online[c.userId]?.online ? 1 : 0);
  // Whoever is online comes first, like the Messenger contact rail.
  const people = uniqueContacts(contacts).sort((a, b) => isOn(b) - isOn(a));
  const count = people.filter(isOn).length;
  return (
    <Box component="aside" aria-label="Đang hoạt động" sx={{ minHeight: 0, overflowY: "auto", p: 1.25 }}>
      {profile}
      <Typography component="h2" sx={{ px: 0.75 }} variant="subtitle1">{`Đang hoạt động${count ? ` · ${count}` : ""}`}</Typography>
      {GROUPS.map(([role, label]) => {
        const group = people.filter((c) => c.role === role);
        return group.length ? (
          <Box key={role} sx={{ pt: 1.5 }}>
            <Typography color="text.secondary" component="h3" sx={{ px: 0.75, textTransform: "uppercase" }} variant="caption">{label}</Typography>
            {group.map((contact) => <ContactRow contact={contact} key={contact.userId} onOpen={onOpen} />)}
          </Box>
        ) : null;
      })}
    </Box>
  );
}
