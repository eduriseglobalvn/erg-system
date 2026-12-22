import { useMutation, useQueryClient } from "@tanstack/react-query";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";

import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import type { GraphQlPortal } from "@/lib/graphql-client";

import { chatKeys, openDirect, type ChatContact, type ChatConversation } from "../api/chat-api";
import { refreshQuery } from "../realtime/refresh-query";
import { ChatAvatar } from "./chat-avatar";
import { uniqueContacts } from "./chat-online-panel";

export function ChatNewMessageDialog({ contacts, open, portal, onClose, onOpened }: {
  contacts: readonly ChatContact[];
  open: boolean;
  portal: GraphQlPortal;
  onClose: () => void;
  onOpened: (conversationId: string) => void;
}) {
  const queryClient = useQueryClient();
  const start = useMutation({
    mutationFn: (userId: string) => openDirect(portal, userId),
    onSuccess: (conversation) => {
      // Listed right away, so the thread opens without waiting for the refetch.
      queryClient.setQueryData<ChatConversation[]>(chatKeys.conversations(), (list) =>
        list && [conversation, ...list.filter((c) => c.id !== conversation.id)]);
      refreshQuery(queryClient, ["chat", "conversations"]);
      onOpened(conversation.id);
      onClose();
    },
  });
  const people = uniqueContacts(contacts);
  return (
    <ErgDialog maxWidth="xs" onClose={onClose} open={open} title="Tin nhắn mới">
      {people.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có ai để nhắn.</Typography> : null}
      <List disablePadding>
        {people.map((contact) => (
          <ListItemButton disabled={start.isPending} key={contact.userId} onClick={() => start.mutate(contact.userId)} sx={{ gap: 1.5 }}>
            <ChatAvatar name={contact.displayName ?? ""} role={contact.role} userId={contact.userId} />
            <ListItemText primary={contact.displayName} secondary={contact.classLabel} />
          </ListItemButton>
        ))}
      </List>
    </ErgDialog>
  );
}
