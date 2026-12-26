import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";

import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import type { GraphQlPortal } from "@/lib/graphql-client";

import type { ChatContact } from "../api/chat-api";
import { ChatAvatar } from "./chat-avatar";
import { ChatMorePeople } from "./chat-more-people";
import { uniqueContacts } from "./chat-online-panel";
import { useOpenDirect } from "./use-open-direct";

export function ChatNewMessageDialog({ contacts, open, portal, onClose, onOpened }: {
  contacts: readonly ChatContact[];
  open: boolean;
  portal: GraphQlPortal;
  onClose: () => void;
  onOpened: (conversationId: string) => void;
}) {
  const start = useOpenDirect(portal, (conversationId) => {
    onOpened(conversationId);
    onClose();
  });
  const people = uniqueContacts(contacts);
  return (
    <ErgDialog maxWidth="xs" onClose={onClose} open={open} title="Tin nhắn mới">
      {people.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có ai để nhắn.</Typography> : null}
      <List disablePadding>
        <ChatMorePeople people={people} render={(contact) => (
          <ListItemButton disabled={start.isPending} key={contact.userId} onClick={() => start.mutate(contact.userId)} sx={{ gap: 1.5 }}>
            <ChatAvatar name={contact.displayName ?? ""} role={contact.role} userId={contact.userId} />
            <ListItemText primary={contact.displayName} secondary={contact.classLabel} />
          </ListItemButton>
        )} />
      </List>
    </ErgDialog>
  );
}
