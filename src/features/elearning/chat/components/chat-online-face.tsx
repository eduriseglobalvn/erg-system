import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import type { ChatContact } from "../api/chat-api";
import { useOnlinePresence } from "../realtime/presence-store";
import { ChatAvatar } from "./chat-avatar";
import { uniqueContacts } from "./chat-online-panel";

/** The fixed width of one face, so names of any length line up. */
const ONLINE_FACE_WIDTH = 72;
/** One line that scrolls sideways, however many people are online. */
export const onlineRowSx = { display: "flex", gap: 0.5, overflowX: "auto", scrollbarWidth: "thin" } as const;
export const onlineFaceSx = { borderRadius: 1, color: "text.primary", flex: `0 0 ${ONLINE_FACE_WIDTH}px`, minWidth: 0, px: 0, py: 0.5 } as const;

/** The contacts who are online now, each once. */
export function useOnlineContacts(contacts: readonly ChatContact[]) {
  const presence = useOnlinePresence();
  return uniqueContacts(contacts).filter((c) => presence[c.userId]?.online);
}

/** Avatar over a short name (the last two words); the button around it carries the full name. */
export function OnlineFace({ contact }: { contact: ChatContact }) {
  const name = contact.displayName ?? "";
  return (
    <Box component="span" sx={{ alignItems: "center", display: "flex", flexDirection: "column", gap: 0.5, minWidth: 0, width: "100%" }}>
      <ChatAvatar name={name} role={contact.role} userId={contact.userId} />
      <Typography component="span" noWrap sx={{ maxWidth: "100%" }} variant="caption">{name.trim().split(/\s+/u).slice(-2).join(" ")}</Typography>
    </Box>
  );
}
