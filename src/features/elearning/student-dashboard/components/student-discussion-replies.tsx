import VerifiedIcon from "@mui/icons-material/VerifiedRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import type { StudentDiscussionComment, StudentDiscussionFeedPost, StudentDiscussionReactionKey } from "@/features/elearning/student-dashboard/types/discussion-feed-types";
import { DELETED_COMMENT_LABEL } from "@/features/elearning/student-dashboard/utils/discussion-feed-state";
import { getReactionTotal, orderThreadReplies } from "@/features/elearning/student-dashboard/utils/discussion-thread-list";
import { MentionText } from "@/features/elearning/student-dashboard/components/discussion-mention";
import type { MentionPerson } from "@/features/elearning/student-dashboard/utils/discussion-mention";
import { HeartButton, TeacherBadge, teacherNameSx, threadIconSx, ThreadAvatar } from "@/features/elearning/student-dashboard/components/student-discussion-thread-parts";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";

const { color, statusTint } = ergEnterpriseTokens;

export type ReplyActions = {
  /** Id of the comment whose page is loading ("" for the top level), to show the busy state. */
  loadingMoreId?: string;
  onLoadMore?: (parentId?: string) => void;
  onHeart: (commentId: string, reaction: StudentDiscussionReactionKey) => void;
  onReplyTo: (target: { id: string; name: string }) => void;
  /** People whose "@name" is highlighted in the text. */
  people?: readonly MentionPerson[];
};

function LoadMoreButton({ busy, label, onClick }: { busy: boolean; label: string; onClick: () => void }) {
  return (
    <Button disabled={busy} size="small" variant="text" onClick={onClick} sx={{ alignSelf: "flex-start", color: color.textMuted, minHeight: 0, minWidth: 0, p: 0, typography: "caption", fontWeight: "fontWeightMedium" }}>
      {busy ? "Đang tải..." : label}
    </Button>
  );
}

function ReplyNode({ actions, comment, nestedUnder, teacherPick }: {
  actions: ReplyActions;
  comment: StudentDiscussionComment;
  /** The root comment when this is a 2nd-level reply: answering it targets the root. */
  nestedUnder?: StudentDiscussionComment;
  teacherPick: boolean;
}) {
  const root = nestedUnder ?? comment;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box
        sx={teacherPick
          ? { bgcolor: statusTint.success.bg, border: `1px solid ${ergAlpha(color.success, 0.3)}`, borderRadius: `${ergEnterpriseTokens.radius.card}px`, px: { xs: 1.5, md: 1.75 }, py: 1.5 }
          : undefined}
      >
        <Box sx={{ display: "flex", gap: 1.5 }}>
          <ThreadAvatar initials={comment.authorInitials} size={nestedUnder ? 28 : 32} tone={teacherPick ? "teacher" : "neutral"} />
          <Box sx={{ alignItems: "flex-start", display: "flex", flex: 1, flexDirection: "column", gap: 0.5, minWidth: 0 }}>
            <Box sx={teacherPick ? { minWidth: 0 } : { bgcolor: color.surfaceMuted, borderRadius: `${ergEnterpriseTokens.radius.card}px`, maxWidth: "100%", minWidth: 0, px: 1.5, py: 1 }}>
            <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
              <Typography variant="subtitle2" sx={comment.authorIsTeacher ? teacherNameSx : undefined}>{comment.authorName}</Typography>
              {comment.authorIsTeacher ? <TeacherBadge /> : null}
              {teacherPick ? (
                <Box component="span" sx={{ alignItems: "center", bgcolor: color.surface, borderRadius: `${ergEnterpriseTokens.radius.chip}px`, color: statusTint.success.color, display: "inline-flex", gap: 0.5, px: 1, py: 0.25, typography: "caption", fontWeight: "fontWeightBold" }}>
                  <VerifiedIcon sx={threadIconSx} />
                  <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>Giáo viên chọn là lời giải hay</Box>
                  <Box component="span" sx={{ display: { md: "none" } }}>Giáo viên</Box>
                </Box>
              ) : null}
            </Box>
            {comment.deleted ? (
              <Typography variant="body2" sx={{ color: color.textMuted, fontStyle: "italic" }}>{DELETED_COMMENT_LABEL}</Typography>
            ) : (
              <Typography variant="body2" sx={{ whiteSpace: "pre-line", wordBreak: "break-word" }}><MentionText people={actions.people ?? []} text={comment.content} /></Typography>
            )}
            </Box>
            <Box sx={{ alignItems: "center", display: "flex", gap: 1.75, pl: teacherPick ? 0 : 1.5 }}>
              <Typography variant="caption" sx={{ color: color.textMuted }}>{comment.createdAtLabel}</Typography>
              {comment.deleted ? null : <>
              <HeartButton active={comment.viewerReaction !== null} count={getReactionTotal(comment.reactions)} label="Thích bình luận" onClick={() => actions.onHeart(comment.id, comment.viewerReaction ?? "love")} />
              <Button size="small" variant="text" onClick={() => actions.onReplyTo({ id: root.id, name: comment.authorName })} sx={{ color: color.textMuted, minHeight: 0, minWidth: 0, p: 0, typography: "caption", fontWeight: "fontWeightMedium" }}>
                Trả lời
              </Button>
              </>}
            </Box>
          </Box>
        </Box>
      </Box>
      {!nestedUnder && (comment.replies.length || comment.hasMoreReplies) ? (
        <Box sx={{ borderLeft: `2px solid ${color.divider}`, display: "flex", flexDirection: "column", gap: 1.5, ml: { xs: 1.25, md: 5 }, pl: 2 }}>
          {comment.hasMoreReplies && actions.onLoadMore ? <LoadMoreButton busy={actions.loadingMoreId === comment.id} label="Xem thêm phản hồi" onClick={() => actions.onLoadMore?.(comment.id)} /> : null}
          {comment.replies.map((reply) => <ReplyNode key={reply.id} actions={actions} comment={reply} nestedUnder={comment} teacherPick={false} />)}
        </Box>
      ) : null}
    </Box>
  );
}

/** Replies indented under the question with a left rule; the teacher's pick comes first, in the green box. */
export function ThreadReplies({ actions, post }: { actions: ReplyActions; post: StudentDiscussionFeedPost }) {
  const replies = orderThreadReplies(post);
  if (!replies.length && !post.hasMoreComments) return null;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      {post.hasMoreComments && actions.onLoadMore ? <LoadMoreButton busy={actions.loadingMoreId === ""} label="Xem thêm bình luận" onClick={() => actions.onLoadMore?.()} /> : null}
      {replies.map((comment) => <ReplyNode key={comment.id} actions={actions} comment={comment} teacherPick={comment.id === post.acceptedReplyId} />)}
    </Box>
  );
}
