import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import type { ChatContact } from "../api/chat-api";
import { usePresence } from "../realtime/presence-store";
import { ChatAvatar, presenceLabel } from "./chat-avatar";

const GROUPS = [["TEACHER", "Giáo viên"], ["STUDENT", "Bạn cùng lớp"], ["STAFF", "IT"]] as const;

/** A teacher of several classes is listed once per class. */
export function uniqueContacts(contacts: readonly ChatContact[]) {
  return [...new Map(contacts.map((c) => [c.userId, c])).values()];
}

function ContactRow({ contact }: { contact: ChatContact }) {
  const presence = usePresence(contact.userId);
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, py: 0.75 }}>
      <ChatAvatar name={contact.displayName ?? ""} role={contact.role} userId={contact.userId} />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{contact.displayName}</Typography>
        <Typography color="text.secondary" component="p" variant="caption">{presenceLabel(presence)}</Typography>
      </Box>
    </Box>
  );
}

export function ChatOnlinePanel({ contacts }: { contacts: readonly ChatContact[] }) {
  const people = uniqueContacts(contacts);
  return (
    <Box component="aside" aria-label="Đang hoạt động" sx={{ minHeight: 0, overflowY: "auto", p: 1.75 }}>
      <Typography component="h2" variant="h6">Đang hoạt động</Typography>
      {GROUPS.map(([role, label]) => {
        const group = people.filter((c) => c.role === role);
        return group.length ? (
          <Box key={role} sx={{ pt: 1.5 }}>
            <Typography color="text.secondary" component="h3" sx={{ textTransform: "uppercase" }} variant="caption">{label}</Typography>
            {group.map((contact) => <ContactRow contact={contact} key={contact.userId} />)}
          </Box>
        ) : null;
      })}
    </Box>
  );
}
