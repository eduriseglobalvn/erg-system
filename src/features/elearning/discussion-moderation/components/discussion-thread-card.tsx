import ChatBubbleIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import FavoriteIcon from "@mui/icons-material/FavoriteBorderRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgPersonAvatar, ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { ModerationPost } from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";
import { lastTeacherAnswer, threadState } from "@/features/elearning/discussion-moderation/discussion-overview";
import { PostTypeBadge } from "@/features/elearning/student-dashboard/components/student-discussion-thread-parts";

/** Title of a thread: its title, else the first line of the question. */
export function threadTitle(post: Pick<ModerationPost, "title" | "content">) {
  return post.title?.trim() || post.content?.trim().split("\n")[0] || "Câu hỏi";
}

const clamp = (lines: number) => ({ display: "-webkit-box", overflow: "hidden", overflowWrap: "anywhere", WebkitBoxOrient: "vertical", WebkitLineClamp: lines }) as const;
const countSx = { alignItems: "center", display: "inline-flex", gap: 0.5, typography: "body2", "& svg": { fontSize: t.size.iconSm } } as const;

/** One card per question thread: who asked, the question and the teacher's newest answer; opening it shows every reply. */
export function DiscussionThreadCard({ onOpen, post }: { onOpen: () => void; post: ModerationPost }) {
  const state = threadState(post);
  const answer = lastTeacherAnswer(post);
  const title = threadTitle(post);
  const excerpt = post.content?.trim() === title ? "" : post.title?.trim() ? post.content?.trim() : post.content?.trim().split("\n").slice(1).join(" ").trim();
  const hearts = post.reactions.find((entry) => entry.reaction === "love")?.count ?? 0;
  return (
    <ButtonBase onClick={onOpen} sx={{ ...ergCardSx, display: "block", opacity: post.hidden ? 0.6 : 1, p: { md: 2.5, xs: 2 }, textAlign: "left", transition: (theme) => theme.transitions.create("border-color"), width: "100%", "&:hover": { borderColor: t.color.borderStrong } }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <ErgPersonAvatar name={post.authorName || (post.authorIsTeacher ? "Giáo Viên" : "Học Viên")} size={40} />
        <Box sx={{ flex: "1 1 140px", minWidth: 0 }}>
          <Typography noWrap variant="subtitle2">{post.authorName || (post.authorIsTeacher ? "Giáo viên" : "Học viên")}</Typography>
          <Typography color="text.secondary" component="p" variant="caption">{`Hoạt động ${formatDateTimeVi(post.latestActivityAt ?? post.createdAt)}`}</Typography>
        </Box>
        {post.hidden ? <ErgStatusChip label="Đã ẩn" tone="neutral" /> : null}
        {post.authorIsTeacher ? <PostTypeBadge teacher /> : null}
        {state === "open" ? <ErgStatusChip label="Chưa trả lời" tone="warning" /> : state === "answered" ? <ErgStatusChip label="Đã trả lời" tone="success" /> : null}
      </Box>
      <Typography sx={{ ...clamp(2), mt: 1.5 }} variant="subtitle1">{title}</Typography>
      {excerpt ? <Typography color="text.secondary" sx={{ ...clamp(3), mt: 0.25 }} variant="body2">{excerpt}</Typography> : null}
      {answer ? (
        <Box sx={{ bgcolor: t.color.primarySofter, borderLeft: `3px solid ${t.color.primary}`, borderRadius: `0 ${t.radius.control}px ${t.radius.control}px 0`, mt: 1.5, px: 1.5, py: 1 }}>
          <Typography sx={{ color: "primary.main" }} variant="subtitle2">{answer.authorName || "Giáo viên"}</Typography>
          <Typography sx={clamp(2)} variant="body2">{answer.content}</Typography>
        </Box>
      ) : null}
      <Box sx={{ color: "text.secondary", display: "flex", gap: 2, mt: 1.5 }}>
        <Box component="span" sx={countSx}><FavoriteIcon /><span aria-label={`${hearts} lượt thích`}>{hearts}</span></Box>
        <Box component="span" sx={countSx}><ChatBubbleIcon /><span>{`${post.commentCount} trả lời`}</span></Box>
      </Box>
    </ButtonBase>
  );
}
