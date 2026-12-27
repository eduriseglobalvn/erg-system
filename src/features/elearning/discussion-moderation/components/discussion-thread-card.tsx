import ChatBubbleIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { ModerationPost } from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";
import { PostTypeBadge } from "@/features/elearning/student-dashboard/components/student-discussion-thread-parts";
import { AuthorLine } from "@/features/elearning/discussion-moderation/components/discussion-moderation-items";

const { color, radius, size } = ergEnterpriseTokens;

/** Title of a thread: its title, else the first line of the question. */
export function threadTitle(post: Pick<ModerationPost, "title" | "content">) {
  return post.title?.trim() || post.content?.trim().split("\n")[0] || "Câu hỏi";
}

/** One compact row per question thread; opening it shows the replies. */
export function DiscussionThreadCard({ onOpen, post }: { onOpen: () => void; post: ModerationPost }) {
  return (
    <ButtonBase
      onClick={onOpen}
      sx={{
        border: `1px solid ${color.border}`,
        borderRadius: `${radius.card}px`,
        display: "block",
        opacity: post.hidden ? 0.6 : 1,
        px: 2,
        py: 1.5,
        textAlign: "left",
        transition: (theme) => theme.transitions.create("background-color"),
        width: "100%",
        "&:hover": { bgcolor: "action.hover" },
      }}
    >
      <PostTypeBadge teacher={post.authorIsTeacher} />
      <Typography noWrap variant="subtitle1" sx={{ mt: 0.5 }}>{threadTitle(post)}</Typography>
      <Stack direction="row" spacing={2} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", mt: 0.5, rowGap: 0.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <AuthorLine name={post.authorName} createdAt={null} hidden={post.hidden} teacher={post.authorIsTeacher} variant="caption" />
        </Box>
        <Box component="span" sx={{ alignItems: "center", color: "text.secondary", display: "inline-flex", gap: 0.5, typography: "caption" }}>
          <ChatBubbleIcon sx={{ fontSize: size.iconSm }} />
          {post.commentCount} trả lời
        </Box>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          Hoạt động {formatDateTimeVi(post.latestActivityAt ?? post.createdAt)}
        </Typography>
      </Stack>
    </ButtonBase>
  );
}
