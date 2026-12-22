import { useState } from "react";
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

export function ChatMessageBubble({ message, mine, readOnly, linkable, onHeart, onReport }: {
  message: ChatMessage;
  mine: boolean;
  readOnly: boolean;
  /** Only the student portal has a page to open a discussion link on. */
  linkable: boolean;
  onHeart: (on: boolean) => void;
  onReport: () => void;
}) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  return (
    <Box sx={{ alignItems: "center", display: "flex", flexDirection: mine ? "row-reverse" : "row", gap: 0.5 }}>
      <Box sx={{ alignItems: mine ? "flex-end" : "flex-start", display: "flex", flexDirection: "column", gap: 0.5, maxWidth: "75%", minWidth: 0 }} title={formatDateTimeVi(message.createdAt)}>
        {message.body ? (
          <Typography sx={{ bgcolor: mine ? "primary.main" : t.color.surfaceMuted, borderRadius: `${t.radius.xl}px`, color: mine ? "primary.contrastText" : "text.primary", overflowWrap: "anywhere", px: 1.75, py: 1, whiteSpace: "pre-wrap" }} variant="body2">{message.body}</Typography>
        ) : null}
        {message.attachments.map((image) => image.url ? (
          <Box alt="Ảnh đính kèm" component="img" key={image.id} src={image.url} sx={{ borderRadius: `${t.radius.card}px`, height: "auto", maxHeight: 240, maxWidth: "100%", objectFit: "contain" }} />
        ) : null)}
        <DiscussionLinkCard clickable={linkable} link={message.link} />
      </Box>
      <IconButton aria-label="Thả tim" aria-pressed={message.heartedByMe} disabled={readOnly} onClick={() => onHeart(!message.heartedByMe)} size="small">
        {message.heartedByMe ? <FavoriteRoundedIcon color="error" fontSize="small" /> : <FavoriteBorderRoundedIcon fontSize="small" />}
      </IconButton>
      {message.heartCount ? <Typography color="text.secondary" variant="caption">{message.heartCount}</Typography> : null}
      {mine ? null : (
        <>
          <IconButton aria-label="Tuỳ chọn tin nhắn" onClick={(event) => setMenu(event.currentTarget)} size="small"><FlagOutlinedIcon fontSize="small" /></IconButton>
          <Menu anchorEl={menu} onClose={() => setMenu(null)} open={Boolean(menu)}>
            <MenuItem onClick={() => { setMenu(null); onReport(); }}>Báo cáo tin nhắn</MenuItem>
          </Menu>
        </>
      )}
    </Box>
  );
}
