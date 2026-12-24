import { useState } from "react";
import { toast } from "sonner";
import ChatBubbleIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import CheckCircleIcon from "@mui/icons-material/CheckCircleRounded";
import FavoriteIcon from "@mui/icons-material/FavoriteRounded";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorderRounded";
import NotificationsIcon from "@mui/icons-material/NotificationsNoneRounded";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActiveRounded";
import PushPinIcon from "@mui/icons-material/PushPinRounded";
import SendIcon from "@mui/icons-material/SendRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { ChatNameCard } from "@/features/elearning/chat/components/chat-presence-bar";
import type { StudentDiscussionFeedPost, StudentDiscussionReactionKey } from "@/features/elearning/student-dashboard/types/discussion-feed-types";
import { getPostCommentCount } from "@/features/elearning/student-dashboard/utils/discussion-feed-state";
import { getReactionTotal } from "@/features/elearning/student-dashboard/utils/discussion-thread-list";
import { MentionField, MentionText } from "@/features/elearning/student-dashboard/components/discussion-mention";
import { mentionedIds, type MentionPerson } from "@/features/elearning/student-dashboard/utils/discussion-mention";
import { ThreadReplies } from "@/features/elearning/student-dashboard/components/student-discussion-replies";
import { PostTypeBadge, SubjectTag, TeacherBadge, ThreadAvatar, teacherNameSx, threadIconSx } from "@/features/elearning/student-dashboard/components/student-discussion-thread-parts";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";

const { color, statusTint } = ergEnterpriseTokens;

type ReplyTarget = { id: string; name: string };

export type DiscussionPostCardProps = {
  /** Opened from a notification or a shared link: comments start open. */
  focused?: boolean;
  onCommentReaction: (postId: string, commentId: string, reaction: StudentDiscussionReactionKey) => void;
  onLoadMore?: (postId: string, parentId?: string) => Promise<void>;
  /** Set for signed-in students: the author's name opens a card with «Nhắn tin». */
  onOpenChat?: (conversationId: string) => void;
  onPostReaction: (postId: string, reaction: StudentDiscussionReactionKey) => void;
  onReply: (postId: string, parentCommentId: string | undefined, content: string, mentionUserIds: string[]) => void;
  onToggleFollow?: (postId: string) => void;
  people: readonly MentionPerson[];
  post: StudentDiscussionFeedPost;
  viewerInitials: string;
};

function CommentComposer({ onClearTarget, onSend, people, target, viewerInitials }: { onClearTarget: () => void; onSend: (content: string) => void; people: readonly MentionPerson[]; target: ReplyTarget | null; viewerInitials: string }) {
  const [draft, setDraft] = useState("");
  const canSend = draft.trim().length > 0;
  function send() {
    if (!canSend) return;
    onSend(draft.trim());
    setDraft("");
  }
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
      {target ? (
        <Typography variant="caption" sx={{ color: color.textMuted, pl: 5.5 }}>
          Đang trả lời {target.name}
          <Button size="small" variant="text" onClick={onClearTarget} sx={{ minHeight: 0, minWidth: 0, ml: 1, p: 0, typography: "caption" }}>Hủy</Button>
        </Typography>
      ) : null}
      <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
        <ThreadAvatar initials={viewerInitials} size={32} tone="me" />
        <MentionField
          fullWidth
          multiline
          maxRows={5}
          size="small"
          people={people}
          value={draft}
          placeholder={target ? `Trả lời ${target.name}...` : "Viết bình luận... gõ @ để nhắc bạn hoặc thầy cô"}
          onChange={setDraft}
          onSubmit={send}
          sx={{ "& .MuiOutlinedInput-root": { bgcolor: color.surfaceMuted, borderRadius: `${ergEnterpriseTokens.radius.shell}px` } }}
        />
        <IconButton aria-label="Gửi" color="primary" disabled={!canSend} onClick={send}><SendIcon /></IconButton>
      </Box>
    </Box>
  );
}

function ActionButton({ active, icon, label, onClick, pressed }: { active?: boolean; icon: React.ReactNode; label: string; onClick?: () => void; pressed?: boolean }) {
  return (
    <ButtonBase
      aria-pressed={pressed}
      disabled={!onClick}
      onClick={onClick}
      sx={{ borderRadius: `${ergEnterpriseTokens.radius.control}px`, color: active ? color.primary : color.textSecondary, flex: 1, gap: 0.75, py: 1, typography: "subtitle2", "&:hover": { bgcolor: color.surfaceMuted } }}
    >
      {icon}
      {label}
    </ButtonBase>
  );
}

/** One thread as a feed post: who asked, what kind of post it is, the text, the like/comment bar and the comments. */
export function DiscussionPostCard({ focused = false, onCommentReaction, onLoadMore, onOpenChat, onPostReaction, onReply, onToggleFollow, people, post, viewerInitials }: DiscussionPostCardProps) {
  const replyCount = getPostCommentCount(post);
  // Short threads read in place; long ones open on demand so the feed stays scannable.
  const [open, setOpen] = useState(focused || replyCount <= 2);
  const [target, setTarget] = useState<ReplyTarget | null>(null);
  const [loadingMoreId, setLoadingMoreId] = useState<string | undefined>();
  const pinned = Boolean(post.pinned);
  const following = Boolean(post.following);
  const liked = post.viewerReaction !== null;
  const hearts = getReactionTotal(post.reactions);
  const title = post.title?.trim();
  const actions = {
    loadingMoreId,
    onLoadMore: onLoadMore ? (parentId?: string) => {
      setLoadingMoreId(parentId ?? "");
      onLoadMore(post.id, parentId)
        .catch(() => toast.error("Không tải thêm được. Vui lòng thử lại."))
        .finally(() => setLoadingMoreId(undefined));
    } : undefined,
    onHeart: (commentId: string, reaction: StudentDiscussionReactionKey) => onCommentReaction(post.id, commentId, reaction),
    onReplyTo: (next: ReplyTarget) => {
      setTarget(next);
      setOpen(true);
    },
    people,
  };
  const authorName = <Typography component="span" variant="subtitle1" sx={post.authorIsTeacher ? teacherNameSx : undefined}>{post.authorName}</Typography>;

  return (
    <Box
      component="article"
      id={`student-discussion-post-${post.id}`}
      sx={{
        bgcolor: color.surface,
        border: `1px solid ${focused ? color.primary : pinned ? ergAlpha(color.warning, 0.45) : color.border}`,
        borderRadius: `${ergEnterpriseTokens.radius.card}px`,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        scrollMarginTop: 96,
      }}
    >
      {pinned ? (
        <Box sx={{ alignItems: "center", bgcolor: statusTint.warning.bg, color: statusTint.warning.color, display: "flex", gap: 0.5, px: { xs: 2, md: 2.5 }, py: 0.75, typography: "caption", fontWeight: "fontWeightBold" }}>
          <PushPinIcon sx={threadIconSx} />
          Thầy cô ghim
        </Box>
      ) : null}
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, px: { xs: 2, md: 2.5 }, pt: 2 }}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
          <ThreadAvatar initials={post.authorInitials} size={44} tone={post.authorIsTeacher ? "teacher" : post.mine ? "me" : "neutral"} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.75 }}>
              {onOpenChat && post.authorId ? <ChatNameCard userId={post.authorId} onOpened={onOpenChat}>{authorName}</ChatNameCard> : authorName}
              {post.authorIsTeacher ? <TeacherBadge /> : null}
              {post.mine ? <Box component="span" sx={{ bgcolor: color.primary, borderRadius: `${ergEnterpriseTokens.radius.chip}px`, color: color.surface, px: 0.75, typography: "caption", fontWeight: "fontWeightBold" }}>Bạn</Box> : null}
            </Box>
            <Typography variant="caption" sx={{ color: color.textMuted }}>{[post.createdAtLabel, post.className ? `Lớp ${post.className}` : ""].filter(Boolean).join(" · ")}</Typography>
          </Box>
        </Box>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.75 }}>
          <PostTypeBadge teacher={Boolean(post.authorIsTeacher)} />
          {post.subject ? <SubjectTag label={`Chủ đề: ${post.subject}`} /> : null}
          {post.acceptedReplyId ? (
            <Box component="span" sx={{ alignItems: "center", color: color.success, display: "inline-flex", gap: 0.5, typography: "caption", fontWeight: "fontWeightBold" }}>
              <CheckCircleIcon sx={threadIconSx} />
              Đã có lời giải
            </Box>
          ) : null}
        </Box>
        {title && !post.content.startsWith(title) ? <Typography variant="h5">{title}</Typography> : null}
        <Typography variant="body1" sx={{ whiteSpace: "pre-line", wordBreak: "break-word" }}><MentionText people={people} text={post.content} /></Typography>
        <Box sx={{ alignItems: "center", color: color.textMuted, display: "flex", justifyContent: "space-between", typography: "caption" }}>
          <Box component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.5 }}>
            <FavoriteIcon sx={{ ...threadIconSx, color: hearts ? color.danger : "inherit" }} />
            {hearts} lượt thích
          </Box>
          <Button size="small" variant="text" onClick={() => setOpen((current) => !current)} sx={{ color: "inherit", minHeight: 0, minWidth: 0, p: 0, typography: "caption" }}>
            {replyCount ? `${replyCount} bình luận` : "Chưa có bình luận"}
          </Button>
        </Box>
      </Box>
      <Box sx={{ borderTop: `1px solid ${color.divider}`, display: "flex", gap: 0.5, mt: 1.25, mx: { xs: 2, md: 2.5 }, py: 0.5 }}>
        <ActionButton active={liked} pressed={liked} icon={liked ? <FavoriteIcon sx={{ ...threadIconSx, color: color.danger }} /> : <FavoriteBorderIcon sx={threadIconSx} />} label="Thích" onClick={() => onPostReaction(post.id, post.viewerReaction ?? "love")} />
        <ActionButton icon={<ChatBubbleIcon sx={threadIconSx} />} label="Bình luận" onClick={() => setOpen(true)} />
        <ActionButton active={following} pressed={following} icon={following ? <NotificationsActiveIcon sx={threadIconSx} /> : <NotificationsIcon sx={threadIconSx} />} label={following ? "Đang theo dõi" : "Theo dõi"} onClick={onToggleFollow ? () => onToggleFollow(post.id) : undefined} />
      </Box>
      {open ? (
        <Box sx={{ borderTop: `1px solid ${color.divider}`, display: "flex", flexDirection: "column", gap: 1.5, mx: { xs: 2, md: 2.5 }, py: 1.5 }}>
          <ThreadReplies actions={actions} post={post} />
          <CommentComposer
            people={people}
            target={target}
            viewerInitials={viewerInitials}
            onClearTarget={() => setTarget(null)}
            onSend={(content) => {
              onReply(post.id, target?.id, content, mentionedIds(content, people));
              setTarget(null);
            }}
          />
        </Box>
      ) : null}
    </Box>
  );
}
