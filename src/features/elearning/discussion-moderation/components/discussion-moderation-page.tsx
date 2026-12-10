import { useContext, useState } from "react";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import type { GraphQlPortal } from "@/lib/graphql-client";
import {
  deleteDiscussionItem,
  discussionModerationKeys,
  loadModerationClasses,
  loadModerationFeed,
  replyDiscussionAsTeacher,
  setDiscussionItemHidden,
} from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";
import { ModerationPostCard, type ModerationAction } from "@/features/elearning/discussion-moderation/components/discussion-moderation-items";

const DONE_MESSAGE: Record<ModerationAction["kind"], string> = {
  delete: "Đã xoá.",
  hide: "Đã ẩn. Học viên không còn thấy nội dung này.",
  show: "Đã hiện lại cho học viên.",
};

/** "Thảo luận" for Teacher (classes they teach) and Admin (every class of the tenant): view, hide, show again, delete. */
export function DiscussionModerationPage({ portal }: { portal: GraphQlPortal }) {
  const queryClient = useQueryClient();
  // Starts on the class picked in the teacher top bar; a new class there restarts the pick.
  const shellClassId = useContext(LmsTeacherShellContext)?.selectedClass?.id ?? "";
  const [picked, setPicked] = useState({ shellClassId, classId: "" });
  const pickedClassId = picked.shellClassId === shellClassId ? picked.classId : "";
  const [pendingDelete, setPendingDelete] = useState<ModerationAction | null>(null);

  const classes = useQuery({
    queryKey: discussionModerationKeys.classes(portal),
    queryFn: ({ signal }) => loadModerationClasses(portal, signal),
  });
  const preferredClassId = pickedClassId || shellClassId;
  const classId = (classes.data?.some((item) => item.id === preferredClassId) ? preferredClassId : classes.data?.[0]?.id) || "";
  const feed = useQuery({
    enabled: Boolean(classId),
    queryKey: discussionModerationKeys.feed(portal, classId),
    queryFn: ({ signal }) => loadModerationFeed(portal, classId, signal),
  });

  const moderate = useMutation({
    mutationFn: async (action: ModerationAction) => {
      if (action.kind === "delete") await deleteDiscussionItem(portal, action.targetType, action.targetId);
      else await setDiscussionItemHidden(portal, action.targetType, action.targetId, action.kind === "hide");
    },
    onSuccess: async (_result, action) => {
      setPendingDelete(null);
      toast.success(DONE_MESSAGE[action.kind]);
      await queryClient.invalidateQueries({ queryKey: discussionModerationKeys.feed(portal, classId) });
    },
  });

  const reply = useMutation({
    mutationFn: ({ content, parentId, postId }: { content: string; parentId: string; postId: string }) =>
      replyDiscussionAsTeacher(portal, postId, parentId, content),
    onSuccess: async () => {
      toast.success("Đã gửi câu trả lời.");
      await queryClient.invalidateQueries({ queryKey: discussionModerationKeys.feed(portal, classId) });
    },
  });

  function handleAction(action: ModerationAction) {
    if (action.kind === "delete") setPendingDelete(action);
    else moderate.mutate(action);
  }

  const posts = feed.data?.items ?? [];
  const loading = classes.isPending || (Boolean(classId) && feed.isPending);

  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ErgPageHeader title="Thảo luận" description="Bài viết và bình luận của học viên theo lớp. Nội dung đã ẩn chỉ giáo viên và quản trị thấy. Bấm “Trả lời” dưới bình luận để trả lời học viên." />
      {classes.data?.length ? (
        <ErgSelect
          label="Lớp"
          onChange={(event) => setPicked({ shellClassId, classId: String(event.target.value) })}
          options={classes.data.map((item) => ({ label: item.name || item.id, value: item.id }))}
          size="small"
          sx={{ maxWidth: 360, mb: 2 }}
          value={classId}
        />
      ) : null}
      {loading ? (
        <Stack spacing={2}>
          <ErgSkeleton height={160} />
          <ErgSkeleton height={160} />
        </Stack>
      ) : !classId ? (
        <ErgEmptyState icon={<ForumRoundedIcon />} title="Chưa có lớp nào" description="Bạn chưa phụ trách lớp nào có thảo luận của học viên." />
      ) : posts.length ? (
        <Stack spacing={2}>
          {posts.map((post) => <ModerationPostCard key={`${post.id}:${feed.dataUpdatedAt}`} portal={portal} post={post} onAction={handleAction} onReply={(postId, parentId, content) => reply.mutateAsync({ content, parentId, postId })} />)}
        </Stack>
      ) : (
        <ErgEmptyState icon={<ForumRoundedIcon />} title="Chưa có bài viết" description="Học viên lớp này chưa đăng bài thảo luận nào." />
      )}
      <ErgConfirmDialog
        confirmLabel="Xoá"
        description={pendingDelete?.targetType === "POST"
          ? "Bài viết cùng mọi bình luận của nó sẽ bị xoá vĩnh viễn."
          : "Nội dung bình luận bị gỡ; học viên và giáo viên thấy dòng “Giáo viên đã xoá bình luận do vi phạm” ở chỗ đó. Các câu trả lời bên dưới vẫn giữ."}
        destructive
        loading={moderate.isPending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && moderate.mutate(pendingDelete)}
        open={Boolean(pendingDelete)}
        title={pendingDelete?.targetType === "POST" ? "Xoá bài viết?" : "Xoá bình luận?"}
      />
    </Box>
  );
}

export function TeacherDiscussionModerationRoute() {
  return <DiscussionModerationPage portal="lms" />;
}

export function AdminDiscussionModerationRoute() {
  return <DiscussionModerationPage portal="lcms" />;
}
