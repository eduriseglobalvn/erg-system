import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { foldSearchText } from "@/domain/formatters/search-text";
import type { GraphQlPortal } from "@/lib/graphql-client";

import { chatKeys, createGroup, updateGroup, type ChatContact, type ChatConversation } from "../api/chat-api";
import { refreshQuery } from "../realtime/refresh-query";
import { ChatAvatar } from "./chat-avatar";

/** The backend's limits. */
const MIN_OTHERS = 2;
const MAX_TITLE = 80;
/** A teacher has over a thousand students: the list shows this many and the search narrows it. */
const MAX_SHOWN = 50;

/** Puts a created or changed conversation on top of the cached list (or drops it when `updated` is null). */
export function useGroupCache() {
  const queryClient = useQueryClient();
  return (id: string, updated: ChatConversation | null) => {
    queryClient.setQueryData<ChatConversation[]>(chatKeys.conversations(), (list) =>
      list && (updated ? [updated, ...list.filter((c) => c.id !== id)] : list.filter((c) => c.id !== id)));
    refreshQuery(queryClient, ["chat", "conversations"]);
  };
}

/** Makes a group out of my contacts, or (with `group`) adds more of them to one I own. */
export function ChatGroupDialog({ contacts, group, open, portal, onClose, onOpened }: {
  contacts: readonly ChatContact[];
  group?: ChatConversation;
  open: boolean;
  portal: GraphQlPortal;
  onClose: () => void;
  onOpened: (conversationId: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [keyword, setKeyword] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const cache = useGroupCache();
  const inGroup = new Set(group?.participants.map((p) => p.userId));
  // A teacher of several classes is listed once.
  const people = [...new Map(contacts.map((c) => [c.userId, c])).values()].filter((c) => !inGroup.has(c.userId));
  const wanted = foldSearchText(keyword);
  const shown = people.filter((c) => !wanted || foldSearchText(c.displayName ?? "").includes(wanted));
  const close = () => { setTitle(""); setKeyword(""); setPicked([]); onClose(); };
  const save = useMutation({
    mutationFn: () => group ? updateGroup(portal, { conversationId: group.id, addUserIds: picked }) : createGroup(portal, title.trim(), picked),
    onSuccess: (conversation) => {
      if (!conversation) return close();
      cache(conversation.id, conversation);
      onOpened(conversation.id);
      close();
    },
  });
  const ready = group ? picked.length > 0 : picked.length >= MIN_OTHERS && title.trim().length > 0;
  return (
    <ErgDialog
      actions={(
        <>
          <Button onClick={close} variant="text">Huỷ</Button>
          <ErgButton disabled={!ready} loading={save.isPending} onClick={() => save.mutate()}>{group ? "Thêm vào nhóm" : "Tạo nhóm"}</ErgButton>
        </>
      )}
      maxWidth="xs" onClose={close} open={open} title={group ? "Thêm thành viên" : "Tạo nhóm chat"}
    >
      <Box sx={{ display: "grid", gap: 1.5 }}>
        {group ? null : <TextField autoFocus fullWidth label="Tên nhóm" onChange={(event) => setTitle(event.target.value)} size="small" slotProps={{ htmlInput: { maxLength: MAX_TITLE } }} value={title} />}
        <TextField fullWidth label="Tìm người" onChange={(event) => setKeyword(event.target.value)} size="small" value={keyword} />
        <Typography color="text.secondary" variant="caption">
          {group ? `Đã chọn ${picked.length} người` : `Đã chọn ${picked.length} người (cần ít nhất ${MIN_OTHERS})`}
        </Typography>
        {shown.length === 0 ? <Typography color="text.secondary" variant="body2">Không còn ai để thêm.</Typography> : null}
        <List disablePadding sx={{ maxHeight: 320, overflowY: "auto" }}>
          {shown.slice(0, MAX_SHOWN).map((contact) => {
            const on = picked.includes(contact.userId);
            return (
              <ListItemButton key={contact.userId} onClick={() => setPicked(on ? picked.filter((id) => id !== contact.userId) : [...picked, contact.userId])} sx={{ gap: 1.5, px: 1 }}>
                <ChatAvatar name={contact.displayName ?? ""} role={contact.role} userId={contact.userId} />
                <ListItemText primary={contact.displayName} secondary={contact.role === "TEACHER" ? "Giáo viên" : contact.classLabel} />
                <Checkbox checked={on} disableRipple edge="end" slotProps={{ input: { "aria-label": `Chọn ${contact.displayName ?? ""}` } }} tabIndex={-1} />
              </ListItemButton>
            );
          })}
        </List>
        {shown.length > MAX_SHOWN ? <Typography color="text.secondary" variant="caption">{`Còn ${shown.length - MAX_SHOWN} người nữa: gõ tên để tìm.`}</Typography> : null}
      </Box>
    </ErgDialog>
  );
}
