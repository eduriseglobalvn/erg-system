import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import type { GraphQlPortal } from "@/lib/graphql-client";

import { updateGroup, type ChatConversation } from "../api/chat-api";
import { useOnlinePresence } from "../realtime/presence-store";
import { ChatAvatar } from "./chat-avatar";
import { useGroupCache } from "./chat-group-dialog";
import { ChatProfileCard } from "./chat-online-panel";

const ROLE_LABEL: Record<string, string> = { STAFF: "IT", STUDENT: "Học sinh", TEACHER: "Giáo viên" };

/**
 * Who is in a group or a class room. In a group its owner renames it, adds and removes people; anyone may leave.
 * A class room follows the class, so nothing can be changed there.
 */
export function ChatGroupInfo({ conversation, me, portal, onAdd, onLeft }: {
  conversation: ChatConversation;
  me: string;
  portal: GraphQlPortal;
  /** Opens the "add members" dialog. */
  onAdd: () => void;
  onLeft: () => void;
}) {
  const { id, kind, ownerUserId, participants } = conversation;
  const editable = kind === "GROUP";
  const owner = editable && ownerUserId === me;
  // A closed group (one a student made earlier) can only lose members.
  const mayChange = owner && !conversation.readOnly;
  const [asking, setAsking] = useState<{ type: "rename" } | { type: "remove"; userId: string; name: string } | { type: "leave" } | null>(null);
  const [title, setTitle] = useState(conversation.title);
  const cache = useGroupCache();
  const online = useOnlinePresence();
  const isOn = (userId: string) => (online[userId]?.online ? 1 : 0);
  const members = [...participants].sort((a, b) => isOn(b.userId) - isOn(a.userId));
  const change = useMutation({
    mutationFn: (input: { title?: string; removeUserIds?: string[] }) => updateGroup(portal, { conversationId: id, ...input }),
    onSuccess: (updated) => {
      setAsking(null);
      cache(id, updated);
      if (!updated) onLeft();
    },
  });
  return (
    <Box>
      <ChatProfileCard name={conversation.title} note={`${editable ? "Nhóm chat" : "Phòng chat của lớp"} · ${participants.length} thành viên`} role={kind} userId="" />
      {editable ? (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center", pb: 1.5 }}>
          {mayChange ? <Button onClick={() => { setTitle(conversation.title); setAsking({ type: "rename" }); }} size="small" variant="outlined">Đổi tên</Button> : null}
          {mayChange ? <Button onClick={onAdd} size="small" variant="outlined">Thêm người</Button> : null}
          <Button color="error" onClick={() => setAsking({ type: "leave" })} size="small" variant="text">Rời nhóm</Button>
        </Box>
      ) : null}
      <Typography color="text.secondary" component="h3" sx={{ pb: 0.25, px: 0.75, textTransform: "uppercase" }} variant="caption">{`Thành viên · ${participants.length}`}</Typography>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {members.map((p) => (
          <Box component="li" key={p.userId} sx={{ alignItems: "center", display: "flex", gap: 1.25, px: 0.75, py: 0.75 }}>
            <ChatAvatar name={p.displayName ?? ""} role={p.role} userId={p.userId} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap variant="subtitle2">{p.userId === me ? `${p.displayName ?? ""} (bạn)` : p.displayName}</Typography>
              <Typography color="text.secondary" component="p" noWrap variant="caption">{p.userId === ownerUserId && editable ? "Trưởng nhóm" : ROLE_LABEL[p.role] ?? ""}</Typography>
            </Box>
            {owner && p.userId !== me ? (
              <IconButton aria-label={`Xoá ${p.displayName ?? ""} khỏi nhóm`} onClick={() => setAsking({ type: "remove", userId: p.userId, name: p.displayName ?? "" })} size="small"><CloseRoundedIcon fontSize="small" /></IconButton>
            ) : null}
          </Box>
        ))}
      </Box>
      <ErgConfirmDialog
        confirmDisabled={!title.trim()} confirmLabel="Lưu" loading={change.isPending} open={asking?.type === "rename"} title="Đổi tên nhóm"
        onCancel={() => setAsking(null)} onConfirm={() => change.mutate({ title: title.trim() })}
      >
        <TextField autoFocus fullWidth label="Tên nhóm" margin="dense" onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} value={title} />
      </ErgConfirmDialog>
      <ErgConfirmDialog
        confirmLabel="Xoá khỏi nhóm" description={asking?.type === "remove" ? `${asking.name} sẽ không còn xem được nhóm này.` : undefined} destructive loading={change.isPending}
        open={asking?.type === "remove"} title="Xoá thành viên" onCancel={() => setAsking(null)}
        onConfirm={() => { if (asking?.type === "remove") change.mutate({ removeUserIds: [asking.userId] }); }}
      />
      <ErgConfirmDialog
        confirmLabel="Rời nhóm" description={owner ? "Bạn là trưởng nhóm: quyền trưởng nhóm sẽ chuyển cho người khác." : "Bạn sẽ không còn nhận tin của nhóm này."} destructive loading={change.isPending}
        open={asking?.type === "leave"} title="Rời nhóm" onCancel={() => setAsking(null)} onConfirm={() => change.mutate({ removeUserIds: [me] })}
      />
    </Box>
  );
}
