import { useState, type ReactNode } from "react";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";

import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { studentPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatMessage } from "../api/chat-api";
import { ChatImage } from "./chat-image";
import { chatBrandGradient } from "./chat-styles";

const ROUND = t.radius.xl;
const TIGHT = 4;
/** Width kept free on the left of the other person's bubbles, where the last one of a run shows their avatar. */
export const BUBBLE_AVATAR = 28;

function DiscussionLinkCard({ link, clickable }: { link: ChatMessage["link"]; clickable: boolean }) {
  if (link?.type !== "discussion" || typeof link.postId !== "string") return null;
  const href = studentPath(`/?tab=discussion&post=${encodeURIComponent(link.postId)}`);
  return (
    <Box {...(clickable ? { component: "a" as const, href } : {})} sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, color: "text.primary", display: "flex", gap: 1, px: 1.5, py: 1, textDecoration: "none" }}>
      <LinkRoundedIcon color="primary" fontSize="small" />
      <Typography variant="subtitle2">{typeof link.title === "string" ? link.title : "Bài trên Thảo luận lớp"}</Typography>
    </Box>
  );
}

/**
 * One Messenger-style bubble. Bubbles of one sender sent in a row form a run: the corners between them are tight
 * and only the last one carries the avatar. Heart and report stay hidden until the row is hovered or focused
 * (always shown on touch screens, which cannot hover).
 */
export function ChatMessageBubble({ message, mine, readOnly, linkable, onHeart, onReport, first = true, last = true, avatar }: {
  message: ChatMessage;
  mine: boolean;
  readOnly: boolean;
  /** Only the student portal has a page to open a discussion link on. */
  linkable: boolean;
  onHeart: (on: boolean) => void;
  onReport: () => void;
  /** First / last bubble of its sender's run. */
  first?: boolean;
  last?: boolean;
  /** The other person's avatar, drawn beside the last bubble of a run. */
  avatar?: ReactNode;
}) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const near = (tight: boolean) => `${tight ? TIGHT : ROUND}px`;
  // Corner order: top-left, top-right, bottom-right, bottom-left.
  const radius = mine
    ? `${ROUND}px ${near(!first)} ${near(!last)} ${ROUND}px`
    : `${near(!first)} ${ROUND}px ${ROUND}px ${near(!last)}`;
  return (
    <Box sx={{
      alignItems: "flex-end", display: "flex", flexDirection: mine ? "row-reverse" : "row", gap: 0.75, mt: first ? 1 : 0.25,
      animation: `chat-bubble-in ${t.motion.duration.base}ms ${t.motion.easing.emphasized}`,
      "@keyframes chat-bubble-in": { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "none" } },
      "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      "& .chat-bubble-actions": { opacity: 0, transition: `opacity ${t.motion.duration.fast}ms` },
      "&:hover .chat-bubble-actions, &:focus-within .chat-bubble-actions": { opacity: 1 },
      "@media (hover: none)": { "& .chat-bubble-actions": { opacity: 1 } },
    }}>
      {mine ? null : <Box sx={{ flexShrink: 0, width: BUBBLE_AVATAR }}>{last ? avatar : null}</Box>}
      <Box sx={{ alignItems: mine ? "flex-end" : "flex-start", display: "flex", flexDirection: "column", gap: 0.5, maxWidth: "70%", minWidth: 0 }} title={formatDateTimeVi(message.createdAt)}>
        {message.body ? (
          <Typography sx={{ background: mine ? chatBrandGradient : t.statusTint.neutral.bg, borderRadius: radius, color: mine ? "primary.contrastText" : "text.primary", overflowWrap: "anywhere", px: 1.5, py: 1, whiteSpace: "pre-wrap" }} variant="body2">{message.body}</Typography>
        ) : null}
        {message.attachments.map((image) => image.url ? <ChatImage key={image.id} src={image.url} /> : null)}
        <DiscussionLinkCard clickable={linkable} link={message.link} />
        {message.heartCount ? (
          <Box sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.chip}px`, display: "flex", gap: 0.25, mt: -1.25, px: 0.75, zIndex: 1 }}>
            <FavoriteRoundedIcon color="error" sx={{ height: 14, width: 14 }} />
            <Typography color="text.secondary" variant="caption">{message.heartCount}</Typography>
          </Box>
        ) : null}
      </Box>
      <Box className="chat-bubble-actions" sx={{ alignItems: "center", alignSelf: "center", display: "flex", flexDirection: mine ? "row-reverse" : "row" }}>
        <IconButton aria-label="Thả tim" aria-pressed={message.heartedByMe} disabled={readOnly} onClick={() => onHeart(!message.heartedByMe)} size="small">
          {message.heartedByMe ? <FavoriteRoundedIcon color="error" fontSize="small" /> : <FavoriteBorderRoundedIcon fontSize="small" />}
        </IconButton>
        {mine ? null : (
          <>
            <IconButton aria-label="Tuỳ chọn tin nhắn" onClick={(event) => setMenu(event.currentTarget)} size="small"><FlagOutlinedIcon fontSize="small" /></IconButton>
            <Menu anchorEl={menu} onClose={() => setMenu(null)} open={Boolean(menu)}>
              <MenuItem onClick={() => { setMenu(null); onReport(); }}>Báo cáo tin nhắn</MenuItem>
            </Menu>
          </>
        )}
      </Box>
    </Box>
  );
}
