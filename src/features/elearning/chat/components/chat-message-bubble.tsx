import { useState, type ReactNode } from "react";
import AddReactionOutlinedIcon from "@mui/icons-material/AddReactionOutlined";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";

import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { studentPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatMessage } from "../api/chat-api";
import { ChatImage } from "./chat-image";
import { HIDDEN_MESSAGE } from "./chat-hidden-message";
import { CHAT_REACTIONS } from "./chat-reactions";
import { chatBrandGradient } from "./chat-styles";

const ROUND = t.radius.xl;
const TIGHT = 4;
/** Width kept free on the left of the other person's bubbles, where the last one of a run shows their avatar. */
export const BUBBLE_AVATAR = 28;

const POP = `chat-pop ${t.motion.duration.base}ms ${t.motion.easing.emphasized}`;
const KEYFRAMES = {
  "@keyframes chat-bubble-in": { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "none" } },
  "@keyframes chat-pop": { from: { opacity: 0, transform: "scale(0.4)" }, to: { opacity: 1, transform: "scale(1)" } },
  "@media (prefers-reduced-motion: reduce)": { "&, & *": { animation: "none !important" } },
};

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
 * One Messenger-style bubble. Bubbles of one sender sent in a row form a run: the corners between them are tight,
 * the first one names its sender (groups) and the last one carries the avatar. The reaction and report buttons stay
 * hidden until the row is hovered or focused (always shown on touch screens, which cannot hover).
 */
export function ChatMessageBubble({ message, mine, readOnly, linkable, onReact, onReport, first = true, last = true, avatar, senderName }: {
  message: ChatMessage;
  mine: boolean;
  readOnly: boolean;
  /** Only the student portal has a page to open a discussion link on. */
  linkable: boolean;
  /** My reaction to this message; "" removes it. */
  onReact: (emoji: string) => void;
  onReport: () => void;
  /** First / last bubble of its sender's run. */
  first?: boolean;
  last?: boolean;
  /** The other person's avatar, drawn beside the last bubble of a run. */
  avatar?: ReactNode;
  /** Shown above the first bubble of someone else's run in a group or class room. */
  senderName?: string;
}) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [picker, setPicker] = useState<HTMLElement | null>(null);
  const near = (tight: boolean) => `${tight ? TIGHT : ROUND}px`;
  // Corner order: top-left, top-right, bottom-right, bottom-left.
  const radius = mine
    ? `${ROUND}px ${near(!first)} ${near(!last)} ${ROUND}px`
    : `${near(!first)} ${ROUND}px ${ROUND}px ${near(!last)}`;
  const reactions = message.reactions ?? [];
  const react = (emoji: string) => { setPicker(null); onReact(message.myReaction === emoji ? "" : emoji); };
  return (
    <Box sx={{
      ...KEYFRAMES,
      alignItems: "flex-end", animation: `chat-bubble-in ${t.motion.duration.base}ms ${t.motion.easing.emphasized}`,
      display: "flex", flexDirection: mine ? "row-reverse" : "row", gap: 0.75, mt: first ? 1 : 0.25,
      "& .chat-bubble-actions": { opacity: picker || menu ? 1 : 0, transition: `opacity ${t.motion.duration.fast}ms` },
      "&:hover .chat-bubble-actions, &:focus-within .chat-bubble-actions": { opacity: 1 },
      "@media (hover: none)": { "& .chat-bubble-actions": { opacity: 1 } },
    }}>
      {mine ? null : <Box sx={{ flexShrink: 0, width: BUBBLE_AVATAR }}>{last ? avatar : null}</Box>}
      <Box sx={{ alignItems: mine ? "flex-end" : "flex-start", display: "flex", flexDirection: "column", gap: 0.5, maxWidth: "70%", minWidth: 0 }} title={formatDateTimeVi(message.createdAt)}>
        {senderName && first && !mine ? <Typography color="text.secondary" sx={{ px: 1.5 }} variant="caption">{senderName}</Typography> : null}
        {message.hidden ? (
          <Typography color="text.secondary" sx={{ bgcolor: t.statusTint.neutral.bg, borderRadius: radius, fontStyle: "italic", px: 1.5, py: 1 }} variant="body2">{HIDDEN_MESSAGE}</Typography>
        ) : null}
        {message.body ? (
          <Typography sx={{ background: mine ? chatBrandGradient : t.statusTint.neutral.bg, borderRadius: radius, color: mine ? "primary.contrastText" : "text.primary", overflowWrap: "anywhere", px: 1.5, py: 1, whiteSpace: "pre-wrap" }} variant="body2">{message.body}</Typography>
        ) : null}
        {message.attachments.map((image) => image.url ? <ChatImage key={image.id} src={image.url} /> : null)}
        <DiscussionLinkCard clickable={linkable} link={message.link} />
        {reactions.length ? (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, justifyContent: mine ? "flex-end" : "flex-start", mt: -1, position: "relative", px: 0.75, zIndex: 1 }}>
            {reactions.map((r) => {
              const own = message.myReaction === r.emoji;
              return (
                <ButtonBase
                  aria-label={`${r.emoji} ${r.count}${own ? ", bấm để bỏ" : ""}`} aria-pressed={own} disabled={readOnly} key={r.emoji} onClick={() => react(r.emoji)}
                  sx={{
                    alignItems: "center", animation: POP, bgcolor: own ? t.color.primarySofter : "background.paper", border: 1, borderColor: own ? "primary.main" : "divider",
                    borderRadius: `${t.radius.chip}px`, boxShadow: t.shadow.float, display: "flex", gap: 0.25, px: 0.75, py: 0.125,
                    transition: `transform ${t.motion.duration.fast}ms ${t.motion.easing.emphasized}`, "&:hover": { transform: "scale(1.12)" },
                  }}
                >
                  <Typography component="span" variant="body2">{r.emoji}</Typography>
                  {r.count > 1 ? <Typography color={own ? "primary.main" : "text.secondary"} component="span" variant="caption">{r.count}</Typography> : null}
                </ButtonBase>
              );
            })}
          </Box>
        ) : null}
      </Box>
      {message.hidden ? null : <Box className="chat-bubble-actions" sx={{ alignItems: "center", alignSelf: "center", display: "flex", flexDirection: mine ? "row-reverse" : "row" }}>
        <IconButton aria-label="Thả cảm xúc" aria-pressed={Boolean(message.myReaction)} disabled={readOnly} onClick={(event) => setPicker(event.currentTarget)} size="small">
          <AddReactionOutlinedIcon fontSize="small" />
        </IconButton>
        <Popover
          anchorEl={picker} anchorOrigin={{ horizontal: "center", vertical: "top" }} onClose={() => setPicker(null)} open={Boolean(picker)}
          slotProps={{ paper: { sx: { borderRadius: `${t.radius.chip}px`, overflow: "visible" } } }} transformOrigin={{ horizontal: "center", vertical: "bottom" }}
        >
          <Box sx={{ ...KEYFRAMES, display: "flex", gap: 0.25, p: 0.5 }}>
            {CHAT_REACTIONS.map((emoji, index) => (
              <ButtonBase
                aria-label={`Thả ${emoji}`} aria-pressed={message.myReaction === emoji} key={emoji} onClick={() => react(emoji)}
                sx={{
                  animation: POP, animationDelay: `${index * 25}ms`, animationFillMode: "backwards", bgcolor: message.myReaction === emoji ? t.color.primarySofter : "transparent",
                  borderRadius: "50%", height: 40, transition: `transform ${t.motion.duration.fast}ms ${t.motion.easing.emphasized}`, typography: "h5", width: 40,
                  "&:hover, &:focus-visible": { transform: "scale(1.35) translateY(-4px)" },
                }}
              >
                {emoji}
              </ButtonBase>
            ))}
          </Box>
        </Popover>
        {mine ? null : (
          <>
            <IconButton aria-label="Tuỳ chọn tin nhắn" onClick={(event) => setMenu(event.currentTarget)} size="small"><FlagOutlinedIcon fontSize="small" /></IconButton>
            <Menu anchorEl={menu} onClose={() => setMenu(null)} open={Boolean(menu)}>
              <MenuItem onClick={() => { setMenu(null); onReport(); }}>Báo cáo tin nhắn</MenuItem>
            </Menu>
          </>
        )}
      </Box>}
    </Box>
  );
}
