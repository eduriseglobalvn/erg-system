import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import MoreHorizIcon from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { loadModerationComments, setDiscussionReactionAsTeacher } from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";
import { MentionField, MentionText } from "@/features/elearning/student-dashboard/components/discussion-mention";
import { mentionedIds, type MentionPerson } from "@/features/elearning/student-dashboard/utils/discussion-mention";
import { HeartButton, PostTypeBadge, TeacherBadge, ThreadAvatar, teacherNameSx } from "@/features/elearning/student-dashboard/components/student-discussion-thread-parts";
import { DELETED_COMMENT_LABEL, mergeCommentPage } from "@/features/elearning/student-dashboard/utils/discussion-feed-state";
import type { GraphQlPortal } from "@/lib/graphql-client";
import type {
  ModerationComment,
  ModerationPost,
  ModerationReply,
  ModerationTargetType,
} from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";

export type ModerationAction = { kind: "hide" | "show" | "delete"; targetType: ModerationTargetType; targetId: string };
type OnAction = (action: ModerationAction) => void;
/** Sends a teacher reply to the post (no parentId) or under a comment; resolves when saved (the feed then reloads). */
export type OnReply = (postId: string, parentId: string | undefined, content: string, mentionUserIds: string[]) => Promise<unknown>;

/** The one open reply box: which post or comment it answers, and what is typed so far. */
export type ReplyDraft = { targetId: string; text: string };

type ReplyControl = {
  draft: ReplyDraft | null;
  onDraft: (draft: ReplyDraft | null) => void;
  onReply: OnReply;
  /** Students of the open class: suggested after "@" and highlighted in the text. */
  people: readonly MentionPerson[];
  postId: string;
  sending: boolean;
};
const ReplyContext = createContext<ReplyControl | null>(null);
function useReplyControl() {
  const control = useContext(ReplyContext);
  if (!control) throw new Error("Discussion items render inside ModerationPostCard");
  return control;
}

/** The answer box takes the whole line, with its buttons below: beside the text they squeezed it to a few letters on a phone. */
function TeacherReplyBox({ draft, parentId }: { draft: ReplyDraft; parentId?: string }) {
  const { onDraft, onReply, people, postId, sending } = useReplyControl();
  async function send() {
    const content = draft.text.trim();
    if (!content || sending) return;
    try {
      await onReply(postId, parentId, content, mentionedIds(content, people));
    } catch {
      // The global mutation toast already reported it; the draft stays so the teacher can retry.
    }
  }
  return (
    <Stack spacing={1} sx={{ mt: 0.5 }}>
      <MentionField autoFocus fullWidth multiline maxRows={6} onChange={(text) => onDraft({ ...draft, text })} people={people} placeholder="Viết câu trả lời, gõ @ để nhắc học viên" size="small" slotProps={{ htmlInput: { "aria-label": "Câu trả lời của giáo viên", maxLength: 4000 } }} value={draft.text} />
      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
        <Button disabled={sending} size="small" variant="text" onClick={() => onDraft(null)}>Huỷ</Button>
        <ErgButton disabled={!draft.text.trim()} loading={sending} onClick={() => void send()} size="small" variant="outlined">Gửi</ErgButton>
      </Stack>
    </Stack>
  );
}

type Reactions = { readonly viewerReaction?: string | null; readonly reactions: ReadonlyArray<{ readonly reaction: string; readonly count: number }> };
const loveCount = (item: Reactions) => item.reactions.find((entry) => entry.reaction === "love")?.count ?? 0;

/** The moderator hearts a post or comment as themselves; the count follows what the server returns. */
function ModerationHeart({ item, portal, targetId, targetType }: { item: Reactions; portal: GraphQlPortal; targetId: string; targetType: ModerationTargetType }) {
  const [state, setState] = useState<Reactions>(item);
  const [busy, setBusy] = useState(false);
  const active = state.viewerReaction === "love";
  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      setState(await setDiscussionReactionAsTeacher(portal, targetType, targetId));
    } catch {
      // The global mutation toast already reported it.
    } finally {
      setBusy(false);
    }
  }
  return <HeartButton active={active} count={loveCount(state)} label={active ? "Bỏ thích" : "Thích"} onClick={() => void toggle()} />;
}

/** Heart, reply and menu in one line right under the item they belong to; the reply box opens below them. */
function ItemActions({ heart, indent, label = "Trả lời", menu, parentId, targetId }: { heart: ReactNode; indent: number; label?: string; menu?: ReactNode; parentId?: string; targetId: string }) {
  const { draft, onDraft, sending } = useReplyControl();
  const open = draft?.targetId === targetId;
  return (
    <Box sx={{ mt: 0.5 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", pl: indent }}>
        {heart}
        {/* Another target keeps what is typed: only "Huỷ" or a sent answer clears it. */}
        <Button aria-expanded={open} disabled={sending} size="small" variant="text" onClick={() => onDraft({ targetId, text: draft?.text ?? "" })} sx={{ minWidth: 0, px: 1, typography: "caption" }}>{label}</Button>
        {menu}
      </Stack>
      {open ? <Box sx={{ pl: { xs: 0, sm: indent } }}><TeacherReplyBox draft={draft} parentId={parentId} /></Box> : null}
    </Box>
  );
}

function ItemMenu({ hidden, onAction, targetId, targetType }: { hidden: boolean; onAction: OnAction; targetId: string; targetType: ModerationTargetType }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const pick = (kind: ModerationAction["kind"]) => {
    setAnchor(null);
    onAction({ kind, targetId, targetType });
  };
  return (
    <>
      <ErgIconButton label={targetType === "POST" ? "Tuỳ chọn bài viết" : "Tuỳ chọn bình luận"} size="small" onClick={(event) => setAnchor(event.currentTarget)}>
        <MoreHorizIcon fontSize="small" />
      </ErgIconButton>
      <Menu anchorEl={anchor} onClose={() => setAnchor(null)} open={Boolean(anchor)}>
        {hidden ? <MenuItem onClick={() => pick("show")}>Hiện lại</MenuItem> : <MenuItem onClick={() => pick("hide")}>Ẩn</MenuItem>}
        <MenuItem onClick={() => pick("delete")} sx={{ color: "error.main" }}>Xoá</MenuItem>
      </Menu>
    </>
  );
}

export function AuthorLine({ name, createdAt, hidden, teacher, variant }: { name: string | null; createdAt: string | null; hidden: boolean; teacher: boolean; variant: "subtitle2" | "caption" }) {
  return (
    <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", minWidth: 0, rowGap: 0.5 }}>
      <Typography variant={variant} sx={teacher ? { ...teacherNameSx, fontWeight: "fontWeightBold" } : { color: "text.primary" }}>{name || (teacher ? "Giáo viên" : "Học viên")}</Typography>
      {teacher ? <TeacherBadge /> : null}
      <Typography variant="caption" sx={{ color: "text.secondary" }}>{formatDateTimeVi(createdAt)}</Typography>
      {hidden ? <ErgStatusChip label="Đã ẩn" tone="warning" /> : null}
    </Stack>
  );
}

function Entry({ item, nested, children }: {
  item: ModerationComment | ModerationReply;
  nested?: boolean;
  children?: ReactNode;
}) {
  const { people } = useReplyControl();
  return (
    <Box sx={{ pl: nested ? { xs: 3, sm: 5 } : 0 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", opacity: item.hidden ? 0.55 : 1 }}>
        <ThreadAvatar initials={item.authorInitials || "HV"} size={32} tone={item.authorIsTeacher ? "teacher" : "neutral"} />
        <Box sx={{ bgcolor: "action.hover", borderRadius: `${ergEnterpriseTokens.radius.card}px`, flex: 1, minWidth: 0, px: 1.5, py: 1 }}>
          <AuthorLine name={item.authorName} createdAt={item.createdAt} hidden={item.hidden} teacher={item.authorIsTeacher} variant="caption" />
          {item.deleted ? (
            <Typography variant="body2" sx={{ color: "text.secondary", fontStyle: "italic" }}>{DELETED_COMMENT_LABEL}</Typography>
          ) : (
            <Typography variant="body2" sx={{ whiteSpace: "pre-line", wordBreak: "break-word" }}><MentionText people={people} text={item.content ?? ""} /></Typography>
          )}
        </Box>
      </Stack>
      {children}
    </Box>
  );
}

function LoadMoreButton({ busy, label, onClick }: { busy: boolean; label: string; onClick: () => void }) {
  return <Button disabled={busy} size="small" variant="text" onClick={onClick} sx={{ alignSelf: "flex-start" }}>{busy ? "Đang tải..." : label}</Button>;
}

type ReplyPage = { hasMore: boolean; items: Array<ModerationComment | ModerationReply> };

/** One question thread with its two comment levels; hidden items stay visible here, dimmed and flagged "Đã ẩn". Older pages load on demand. */
export function ModerationPostCard({ draft, people = [], portal, post, onAction, onDraft, onReply, sending }: {
  /** Kept by the page: this card remounts whenever the feed reloads, and a half-written answer must survive that. */
  draft: ReplyDraft | null;
  people?: readonly MentionPerson[];
  portal: GraphQlPortal;
  post: ModerationPost;
  onAction: OnAction;
  onDraft: (draft: ReplyDraft | null) => void;
  onReply: OnReply;
  sending: boolean;
}) {
  const [comments, setComments] = useState<readonly ModerationComment[]>(post.comments);
  const [hasMoreComments, setHasMoreComments] = useState(post.hasMoreComments);
  const [replyPages, setReplyPages] = useState<Record<string, ReplyPage>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  // Next page per parent ("" = top level); page 0 is already embedded in the feed.
  const nextPage = useRef(new Map<string, number>());
  const loading = useRef(new Set<string>());

  async function loadMore(parentId?: string) {
    const key = parentId ?? "";
    if (loading.current.has(key)) return;
    const page = nextPage.current.get(key) ?? 1;
    loading.current.add(key);
    setBusyKey(key);
    try {
      const result = await loadModerationComments(portal, post.id, parentId, page);
      nextPage.current.set(key, page + 1);
      if (parentId) {
        setReplyPages((current) => {
          const existing = current[parentId]?.items ?? comments.find((comment) => comment.id === parentId)?.replies ?? [];
          return { ...current, [parentId]: { hasMore: result.hasNext, items: mergeCommentPage(existing, result.items) } };
        });
      } else {
        setComments((current) => mergeCommentPage(current, result.items));
        setHasMoreComments(result.hasNext);
      }
    } catch {
      toast.error("Không tải thêm được. Vui lòng thử lại.");
    } finally {
      loading.current.delete(key);
      setBusyKey(null);
    }
  }

  const actionsOf = (item: ModerationComment | ModerationReply) => (item.deleted ? null : (
    <ItemActions
      heart={<ModerationHeart item={item} portal={portal} targetId={item.id} targetType="COMMENT" />}
      indent={5}
      menu={<ItemMenu hidden={item.hidden} onAction={onAction} targetId={item.id} targetType="COMMENT" />}
      parentId={item.id}
      targetId={item.id}
    />
  ));

  return (
    <ReplyContext.Provider value={{ draft, onDraft, onReply, people, postId: post.id, sending }}>
    <Card variant="outlined" sx={{ borderRadius: `${ergEnterpriseTokens.radius.card}px`, p: { xs: 2, md: 3 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", opacity: post.hidden ? 0.55 : 1 }}>
        <ThreadAvatar initials={post.authorInitials || "HV"} size={40} tone={post.authorIsTeacher ? "teacher" : "neutral"} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <AuthorLine name={post.authorName} createdAt={post.createdAt} hidden={post.hidden} teacher={post.authorIsTeacher} variant="subtitle2" />
          {post.title && post.title !== post.content ? <Typography variant="subtitle1" sx={{ mt: 1 }}>{post.title}</Typography> : null}
          <Box sx={{ mt: 0.75 }}><PostTypeBadge teacher={post.authorIsTeacher} /></Box>
          <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: "pre-line", wordBreak: "break-word" }}><MentionText people={people} text={post.content ?? ""} /></Typography>
        </Box>
        <ItemMenu hidden={post.hidden} onAction={onAction} targetId={post.id} targetType="POST" />
      </Stack>
      <ItemActions heart={<ModerationHeart item={post} portal={portal} targetId={post.id} targetType="POST" />} indent={6.5} label="Trả lời câu hỏi" targetId={post.id} />
      {comments.length || hasMoreComments ? (
        <Stack spacing={1.25} sx={{ mt: 2 }}>
          {hasMoreComments ? <LoadMoreButton busy={busyKey === ""} label="Xem thêm bình luận" onClick={() => void loadMore()} /> : null}
          {comments.map((comment) => {
            const replyPage = replyPages[comment.id];
            const replies = replyPage?.items ?? comment.replies;
            const hasMoreReplies = replyPage ? replyPage.hasMore : comment.hasMoreReplies;
            return (
              <Entry key={comment.id} item={comment}>
                {actionsOf(comment)}
                {replies.length || hasMoreReplies ? (
                  <Stack spacing={1} sx={{ mt: 1 }}>
                    {hasMoreReplies ? <LoadMoreButton busy={busyKey === comment.id} label="Xem thêm phản hồi" onClick={() => void loadMore(comment.id)} /> : null}
                    {replies.map((reply) => <Entry key={reply.id} item={reply} nested>{actionsOf(reply)}</Entry>)}
                  </Stack>
                ) : null}
              </Entry>
            );
          })}
        </Stack>
      ) : null}
    </Card>
    </ReplyContext.Provider>
  );
}
