import type { ReactNode } from "react";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatContact } from "../api/chat-api";
import { useOnlinePresence, usePresence } from "../realtime/presence-store";
import { ChatAvatar, presenceLabel } from "./chat-avatar";
import { ChatMorePeople } from "./chat-more-people";
import { chatBrandGradient } from "./chat-styles";

/** Someone in the rail; IT staff come from their own list and have no class. */
export type RailPerson = Pick<ChatContact, "userId" | "displayName" | "role">;

const GROUPS = [
  { role: "TEACHER", label: "Giáo viên", icon: <SchoolRoundedIcon fontSize="inherit" /> },
  { role: "STAFF", label: "IT hỗ trợ", icon: <SupportAgentRoundedIcon fontSize="inherit" /> },
  { role: "STUDENT", label: "Bạn cùng lớp", icon: <GroupsRoundedIcon fontSize="inherit" /> },
] as const;

/** A teacher of several classes is listed once per class; someone who is both teacher and IT stays in both groups. */
export function uniqueContacts<T extends RailPerson>(contacts: readonly T[]) {
  return [...new Map(contacts.map((c) => [`${c.role}:${c.userId}`, c])).values()];
}

function ContactRow({ contact, onOpen }: { contact: RailPerson; onOpen?: (person: RailPerson) => void }) {
  const presence = usePresence(contact.userId);
  return (
    <ButtonBase disabled={!onOpen} onClick={() => onOpen?.(contact)} sx={{ alignItems: "center", borderRadius: `${t.radius.control}px`, display: "flex", gap: 1.25, justifyContent: "flex-start", px: 0.75, py: 0.75, textAlign: "left", transition: `background-color ${t.motion.duration.fast}ms`, width: "100%", "&:hover": { bgcolor: "action.hover" } }}>
      <ChatAvatar name={contact.displayName ?? ""} role={contact.role} userId={contact.userId} />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{contact.displayName}</Typography>
        <Typography color={presence.online ? "success.main" : "text.secondary"} component="p" noWrap variant="caption">{presenceLabel(presence)}</Typography>
      </Box>
    </ButtonBase>
  );
}

/** Who the open conversation is with: a brand banner, large avatar, name, a line about them and their presence. */
export function ChatProfileCard({ userId, name, role, note }: { userId: string; name: string; role?: string; note?: string }) {
  const presence = usePresence(userId);
  return (
    <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 1.5, mx: -1.25, mt: -1.25, pb: 2, textAlign: "center" }}>
      <Box sx={{ background: chatBrandGradient, height: 64 }} />
      <Box sx={{ alignItems: "center", display: "flex", flexDirection: "column", gap: 0.25, mt: -4.5, px: 1.5 }}>
        <Box sx={{ bgcolor: "background.paper", borderRadius: "50%", p: 0.5 }}>
          <ChatAvatar name={name} role={role} size={72} userId={userId} />
        </Box>
        <Typography sx={{ pt: 0.5 }} variant="subtitle1">{name}</Typography>
        {note ? <Typography color="text.secondary" variant="body2">{note}</Typography> : null}
        {userId ? <Typography color={presence.online ? "success.main" : "text.secondary"} variant="caption">{presenceLabel(presence)}</Typography> : null}
      </Box>
    </Box>
  );
}

/**
 * The contact rail: Giáo viên, IT hỗ trợ, then Bạn cùng lớp (a teacher's own students are listed as «Học sinh»).
 * `onOpen` makes each person a button; `profile` sits above the list.
 */
export function ChatOnlinePanel({ contacts, onOpen, profile, studentLabel = "Bạn cùng lớp" }: {
  contacts: readonly RailPerson[];
  onOpen?: (person: RailPerson) => void;
  profile?: ReactNode;
  studentLabel?: string;
}) {
  const online = useOnlinePresence();
  const isOn = (c: RailPerson) => (online[c.userId]?.online ? 1 : 0);
  // Whoever is online comes first, like the Messenger contact rail.
  const people = uniqueContacts(contacts).sort((a, b) => isOn(b) - isOn(a));
  const count = new Set(people.filter(isOn).map((c) => c.userId)).size;
  return (
    <Box component="aside" aria-label="Đang hoạt động" sx={{ minHeight: 0, overflowY: "auto", p: 1.25 }}>
      {profile}
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, px: 0.75 }}>
        <Typography component="h2" sx={{ flex: 1 }} variant="subtitle1">Đang hoạt động</Typography>
        <Typography sx={{ bgcolor: count ? t.statusTint.success.bg : t.statusTint.neutral.bg, borderRadius: `${t.radius.chip}px`, color: count ? t.statusTint.success.color : "text.secondary", px: 1, py: 0.25 }} variant="caption">{`${count} online`}</Typography>
      </Box>
      {GROUPS.map(({ role, label, icon }) => {
        const group = people.filter((c) => c.role === role);
        return group.length ? (
          <Box key={role} sx={{ pt: 1.5 }}>
            <Typography color="text.secondary" component="h3" sx={{ alignItems: "center", display: "flex", gap: 0.75, pb: 0.25, px: 0.75, textTransform: "uppercase" }} variant="caption">
              {icon}{`${role === "STUDENT" ? studentLabel : label} · ${group.length}`}
            </Typography>
            <ChatMorePeople people={group} render={(contact) => <ContactRow contact={contact} key={contact.userId} onOpen={onOpen} />} />
          </Box>
        ) : null;
      })}
    </Box>
  );
}
