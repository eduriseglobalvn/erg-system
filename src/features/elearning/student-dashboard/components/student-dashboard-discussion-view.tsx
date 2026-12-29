import { useMemo, useState } from "react";
import AddIcon from "@mui/icons-material/AddRounded";
import SearchIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { ErgLoadingSkeleton } from "@/components/erg-mui/erg-feedback";
import { ChatPresenceBar } from "@/features/elearning/chat/components/chat-presence-bar";
import type { StudentDiscussionFeedPost, StudentDiscussionReactionKey } from "@/features/elearning/student-dashboard/types/discussion-feed-types";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDiscussionImageAttachment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { getInitials } from "@/features/elearning/student-dashboard/utils/student-dashboard-workspace-utils";
import {
  getDiscussionSubjects,
  isUnanswered,
  selectDiscussionThreads,
  type DiscussionListFilter,
} from "@/features/elearning/student-dashboard/utils/discussion-thread-list";
import { EmptyPanel } from "@/features/elearning/student-dashboard/components/student-dashboard-view-primitives";
import type { MentionPerson } from "@/features/elearning/student-dashboard/utils/discussion-mention";
import { AskQuestionDialog } from "@/features/elearning/student-dashboard/components/student-discussion-ask-dialog";
import { DiscussionPostCard } from "@/features/elearning/student-dashboard/components/student-discussion-post-card";
import { ThreadFilters } from "@/features/elearning/student-dashboard/components/student-discussion-thread-list";
import { ThreadAvatar } from "@/features/elearning/student-dashboard/components/student-discussion-thread-parts";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { color, statusTint } = ergEnterpriseTokens;

const cardSx = { bgcolor: color.surface, border: `1px solid ${color.border}`, borderRadius: `${ergEnterpriseTokens.radius.card}px` } as const;

const RULES = [
  "Viết rõ câu hỏi và phần bạn chưa hiểu.",
  "Gõ @ để nhắc bạn cùng lớp hoặc thầy cô; người được nhắc sẽ nhận thông báo.",
  "Lịch sự, đúng chủ đề. Giáo viên xem và duyệt mọi bài viết.",
];

function Stat({ label, tint, value }: { label: string; tint: { bg: string; color: string }; value: number }) {
  return (
    <Box sx={{ bgcolor: tint.bg, borderRadius: `${ergEnterpriseTokens.radius.control}px`, color: tint.color, flex: 1, minWidth: 0, px: 1.5, py: 1 }}>
      <Typography variant="h5" sx={{ color: "inherit" }}>{value}</Typography>
      <Typography variant="caption" sx={{ color: "inherit", display: "block" }}>{label}</Typography>
    </Box>
  );
}

/** Thảo luận: a class feed; on a phone the "what are you wondering?" box is the way to ask. Each thread is a post card with its comments; filters and class figures sit beside it on a wide screen. */
export function DiscussionView({
  copy,
  chat,
  loading = false,
  mentionPeople = [],
  posts,
  studentClass,
  viewerName = "",
  onAddComment,
  onCommentReaction,
  onCreatePost,
  onPostReaction,
  onLoadMore,
  onToggleFollow,
}: {
  copy: DashboardCopy;
  /** The feed is still on its way: no "no discussion yet" panel. */
  loading?: boolean;
  /** Signed-in students only: who is online, and «Nhắn tin». */
  chat?: { classId: string; onOpened: (conversationId: string) => void };
  /** Classmates and teachers the student may tag with "@". */
  mentionPeople?: readonly MentionPerson[];
  posts: StudentDiscussionFeedPost[];
  studentClass: string;
  viewerName?: string;
  onAddComment: (postId: string, parentCommentId: string | undefined, content: string, attachments: StudentDiscussionImageAttachment[], mentionUserIds?: string[]) => void;
  onCommentReaction: (postId: string, commentId: string, reaction: StudentDiscussionReactionKey) => void;
  onCreatePost: (content: string, attachments: StudentDiscussionImageAttachment[], subject?: string, mentionUserIds?: string[]) => void;
  onPostReaction: (postId: string, reaction: StudentDiscussionReactionKey) => void;
  onLoadMore?: (postId: string, parentId?: string) => Promise<void>;
  onToggleFollow?: (postId: string) => void;
}) {
  const [filter, setFilter] = useState<DiscussionListFilter>("latest");
  const [subject, setSubject] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);
  // A notification or a shared link names the post to open.
  const [focusId] = useState(() => new URLSearchParams(window.location.search).get("post"));

  const subjects = useMemo(() => getDiscussionSubjects(posts), [posts]);
  const visible = useMemo(() => selectDiscussionThreads(posts, filter, subject, query), [posts, filter, subject, query]);
  const unansweredCount = useMemo(() => posts.filter(isUnanswered).length, [posts]);
  const teacherCount = useMemo(() => posts.filter((post) => post.authorIsTeacher).length, [posts]);
  // The reader is in the list only so that an "@" naming them stands out.
  const people = useMemo(() => (viewerName ? [...mentionPeople, { id: "", name: viewerName, self: true }] : mentionPeople), [mentionPeople, viewerName]);
  // Who is online sits in the side column; without one, in a single line above the feed.
  const hasAside = useMediaQuery(useTheme().breakpoints.up("lg"));
  const viewerInitials = getInitials(viewerName);
  const firstName = viewerName.trim().split(/\s+/u).pop() ?? "";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 1.5, md: 2.25 } }}>
      <Box sx={{ alignItems: { md: "center" }, display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 1.5, justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h1">{copy.discussionTitle} {studentClass}</Typography>
          <Typography variant="body2" sx={{ color: color.textMuted }}>{copy.discussionDescription}</Typography>
        </Box>
        <TextField
          size="small"
          placeholder="Tìm trong thảo luận"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          slotProps={{ htmlInput: { "aria-label": "Tìm trong thảo luận" }, input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
          sx={{ bgcolor: color.surface, borderRadius: `${ergEnterpriseTokens.radius.control}px`, width: { xs: "100%", md: 300 } }}
        />
      </Box>

      {chat && !hasAside ? <ChatPresenceBar layout="row" classId={chat.classId} onOpened={chat.onOpened} /> : null}

      <Box sx={{ alignItems: "start", display: "grid", gap: { xs: 1.5, md: 2.25 }, gridTemplateColumns: { lg: "minmax(0, 1fr) 320px" } }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 1.5, md: 2 }, minWidth: 0 }}>
          <Box sx={{ ...cardSx, alignItems: "center", display: "flex", gap: 1.5, p: { xs: 1.5, md: 2 } }}>
            <ThreadAvatar initials={viewerInitials} size={44} tone="me" />
            <ButtonBase
              onClick={() => setAsking(true)}
              sx={{ bgcolor: color.surfaceMuted, borderRadius: `${ergEnterpriseTokens.radius.shell}px`, color: color.textMuted, flex: 1, justifyContent: "flex-start", minWidth: 0, px: 2, py: 1.25, textAlign: "left", typography: "body2", "&:hover": { bgcolor: color.primarySofter } }}
            >
              {firstName ? `${firstName} ơi, bạn đang thắc mắc điều gì?` : "Bạn đang thắc mắc điều gì?"}
            </ButtonBase>
            <Button startIcon={<AddIcon />} variant="contained" onClick={() => setAsking(true)} sx={{ display: { xs: "none", md: "inline-flex" } }}>Đặt câu hỏi</Button>
          </Box>

          <Box sx={{ display: { lg: "none" } }}>
            <ThreadFilters filter={filter} subject={subject} subjects={subjects} unansweredCount={unansweredCount} onFilter={setFilter} onSubject={setSubject} />
          </Box>

          {posts.length === 0 && loading ? (
            <ErgLoadingSkeleton rows={4} />
          ) : posts.length === 0 ? (
            <EmptyPanel title={copy.discussionEmptyTitle} description={copy.discussionEmptyDescription} />
          ) : visible.length ? (
            visible.map((post) => (
              <DiscussionPostCard
                key={post.id}
                focused={post.id === focusId}
                people={people}
                post={post}
                viewerInitials={viewerInitials}
                onCommentReaction={onCommentReaction}
                onLoadMore={onLoadMore}
                onOpenChat={chat?.onOpened}
                onPostReaction={onPostReaction}
                onReply={(postId, parentCommentId, content, mentionUserIds) => onAddComment(postId, parentCommentId, content, [], mentionUserIds)}
                onToggleFollow={onToggleFollow}
              />
            ))
          ) : (
            <Typography variant="body2" sx={{ ...cardSx, color: color.textMuted, p: 2.25 }}>Không có bài nào phù hợp.</Typography>
          )}
        </Box>

        <Box component="aside" sx={{ display: { xs: "none", lg: "flex" }, flexDirection: "column", gap: 2, position: "sticky", top: 16 }}>
          <Box sx={{ ...cardSx, display: "flex", flexDirection: "column", gap: 1.5, p: 2 }}>
            <Typography variant="subtitle1">Lớp {studentClass}</Typography>
            <Box sx={{ display: "flex", gap: 1 }}>
              <Stat label="Bài thảo luận" tint={statusTint.info} value={posts.length} />
              <Stat label="Chưa có trả lời" tint={statusTint.warning} value={unansweredCount} />
              <Stat label="Của giáo viên" tint={statusTint.success} value={teacherCount} />
            </Box>
          </Box>
          {chat && hasAside ? <ChatPresenceBar layout="card" classId={chat.classId} onOpened={chat.onOpened} /> : null}
          <Box sx={{ ...cardSx, display: "flex", flexDirection: "column", gap: 1, p: 2 }}>
            <Typography variant="subtitle1">Lọc bài</Typography>
            <Box sx={{ mx: -2.25, my: -1.5 }}>
              <ThreadFilters filter={filter} subject={subject} subjects={subjects} unansweredCount={unansweredCount} onFilter={setFilter} onSubject={setSubject} />
            </Box>
          </Box>
          <Box sx={{ ...cardSx, display: "flex", flexDirection: "column", gap: 1, p: 2 }}>
            <Typography variant="subtitle1">Cách thảo luận</Typography>
            {RULES.map((rule) => <Typography key={rule} variant="body2" sx={{ color: color.textSecondary }}>• {rule}</Typography>)}
          </Box>
        </Box>
      </Box>

      <AskQuestionDialog
        open={asking}
        people={mentionPeople}
        subjects={subjects}
        onClose={() => setAsking(false)}
        onSubmit={(content, chosenSubject, mentionUserIds) => {
          onCreatePost(content, [], chosenSubject, mentionUserIds);
          setAsking(false);
        }}
      />
    </Box>
  );
}
