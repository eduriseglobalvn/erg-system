import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadContacts, studentChatPortal } from "../api/chat-api";
import { usePresence } from "../realtime/presence-store";
import { presenceLabel } from "./chat-avatar";
import { OnlineFace, onlineFaceSx, onlineRowSx, useOnlineContacts } from "./chat-online-face";
import { useOpenDirect } from "./use-open-direct";

// Students only (Thảo luận), hence the fixed portal.
const useContacts = () =>
  useQuery({ queryKey: chatKeys.contacts, queryFn: ({ signal }) => loadContacts(studentChatPortal(), signal) }).data ?? [];

/** A name that opens a card with «Nhắn tin»; plain `children` for anyone the viewer may not message. */
export function ChatNameCard({ userId, onOpened, children, face = false }: {
  userId: string;
  onOpened: (conversationId: string) => void;
  children: ReactNode;
  /** `children` is an `OnlineFace`: a fixed-width button named after the whole person. */
  face?: boolean;
}) {
  const contact = useContacts().find((c) => c.userId === userId);
  const presence = usePresence(userId);
  const start = useOpenDirect(studentChatPortal(), onOpened);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!contact) return children;
  return (
    <>
      <Button aria-haspopup="dialog" aria-label={face ? contact.displayName ?? undefined : undefined} onClick={(event) => setAnchor(event.currentTarget)} sx={face ? onlineFaceSx : { color: "text.primary", gap: 1, minWidth: 0, p: 0.5 }} variant="text">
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

/** What the side card shows before «Xem tất cả»: two rows of four. */
const CARD_PREVIEW = 8;

/**
 * The classmates of `classId` who are online now; nothing while nobody is. Its height does not grow with the class:
 * `row` is one line that scrolls sideways, `card` (the side column) is two rows with the rest behind «Xem tất cả».
 */
export function ChatPresenceBar({ classId, layout, onOpened }: { classId: string; layout: "row" | "card"; onOpened: (conversationId: string) => void }) {
  const online = useOnlineContacts(useContacts().filter((c) => c.role === "STUDENT" && c.academicClassId === classId));
  const [all, setAll] = useState(false);
  if (!online.length) return null;
  const card = layout === "card";
  const shown = card && !all ? online.slice(0, CARD_PREVIEW) : online;
  return (
    <Box component="section" aria-label="Đang hoạt động" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, minWidth: 0, p: card ? 2 : 1.5 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, pb: 0.5 }}>
        <Typography component="h2" sx={{ flex: 1 }} variant="subtitle1">Đang hoạt động</Typography>
        <Typography sx={{ bgcolor: t.statusTint.success.bg, borderRadius: `${t.radius.chip}px`, color: t.statusTint.success.color, px: 1, py: 0.25 }} variant="caption">{`${online.length} bạn`}</Typography>
      </Box>
      <Box sx={card ? { display: "grid", gap: 0.5, gridTemplateColumns: "repeat(4, minmax(0, 1fr))", maxHeight: 300, overflowY: "auto" } : onlineRowSx}>
        {shown.map((contact) => (
          <ChatNameCard face key={contact.userId} onOpened={onOpened} userId={contact.userId}><OnlineFace contact={contact} /></ChatNameCard>
        ))}
      </Box>
      {card && online.length > CARD_PREVIEW ? (
        <Button aria-expanded={all} fullWidth onClick={() => setAll(!all)} size="small" variant="text">{all ? "Thu gọn" : `Xem tất cả (${online.length})`}</Button>
      ) : null}
    </Box>
  );
}
