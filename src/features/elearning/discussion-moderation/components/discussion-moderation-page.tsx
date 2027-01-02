import { useContext, useState, type ReactNode } from "react";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgCard, ErgPersonAvatar, ergCardRowSx } from "@/components/erg-mui/erg-card-parts";
import { ergChipTabsSx, ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import { useIsMobile } from "@/hooks/use-mobile";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { adminPath, teacherPath } from "@/platform/workspaces/workspace-paths";
import {
  createDiscussionAsTeacher,
  deleteDiscussionItem,
  discussionModerationKeys,
  loadModerationClasses,
  loadModerationFeed,
  replyDiscussionAsTeacher,
  setDiscussionItemHidden,
  type ModerationPost,
} from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";
import { filterThreads, topAskers, type ThreadFilter } from "@/features/elearning/discussion-moderation/discussion-overview";
import { DiscussionCreateDialog } from "@/features/elearning/discussion-moderation/components/discussion-create-dialog";
import { ModerationPostCard, type ModerationAction, type ReplyDraft } from "@/features/elearning/discussion-moderation/components/discussion-moderation-items";
import { DiscussionThreadCard } from "@/features/elearning/discussion-moderation/components/discussion-thread-card";
import { TeacherQuestionThreads } from "@/features/elearning/discussion-moderation/components/teacher-question-threads";
import { chatKeys, loadConversations } from "@/features/elearning/chat/api/chat-api";
import { useMentionPeople } from "@/features/elearning/student-dashboard/hooks/use-mention-people";
import { BugReportDialog } from "@/features/elearning/chat/components/bug-report-dialog";
import { ChatConversationList } from "@/features/elearning/chat/components/chat-conversation-list";

const FILTERS: { key: ThreadFilter; label: string }[] = [{ key: "all", label: "Tất cả" }, { key: "open", label: "Chưa trả lời" }, { key: "answered", label: "Đã trả lời" }, { key: "hidden", label: "Đã ẩn" }];

const DONE_MESSAGE: Record<ModerationAction["kind"], string> = {
  delete: "Đã xoá.",
  hide: "Đã ẩn. Học viên không còn thấy nội dung này.",
  show: "Đã hiện lại cho học viên.",
};

const classSize = ({ postCount, hiddenCount }: { postCount: number; hiddenCount: number }) =>
  (postCount ? [`${postCount} câu hỏi${hiddenCount ? `, ${hiddenCount} mục đang ẩn` : ""}`] : []);

/** "Thảo luận" for Teacher (classes they teach) and Admin (every class of the tenant): question threads, replies, hide, show again, delete. */
export function DiscussionModerationPage({ portal, tabs }: { portal: GraphQlPortal; tabs?: ReactNode }) {
  const [filter, setFilter] = useState<ThreadFilter>("all");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const shell = useContext(LmsTeacherShellContext);
  // Starts on the class picked in the teacher top bar; a new class there restarts the pick.
  const shellClassId = shell?.selectedClass?.id ?? "";
  // The backend lists every class for wildcard roles; in the teacher workspace keep only the classes of the top bar.
  const shellClassIds = shell?.selectedClassOptions.length ? new Set(shell.selectedClassOptions.map((item) => item.id)) : null;
  // A mention notice links here with `?classId=<id>&post=<id>`: start on that class with the thread open.
  const [linked] = useState(() => {
    const search = new URLSearchParams(window.location.search);
    return { classId: search.get("classId") ?? "", postId: search.get("post") ?? "" };
  });
  const [picked, setPicked] = useState({ shellClassId, classId: linked.classId });
  const pickedClassId = picked.shellClassId === shellClassId ? picked.classId : "";
  const [pendingDelete, setPendingDelete] = useState<ModerationAction | null>(null);
  const [opened, setOpened] = useState<{ classId: string; postId: string } | null>(linked.classId && linked.postId ? linked : null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<ReplyDraft | null>(null);

  const classes = useQuery({
    queryKey: discussionModerationKeys.classes(portal),
    queryFn: ({ signal }) => loadModerationClasses(portal, signal),
  });
  // The class a notice links to stays reachable even when the top bar is on another school.
  // Admin has every class of the tenant: the ones with something to read come first.
  const classOptions = shellClassIds
    ? classes.data?.filter((item) => shellClassIds.has(item.id) || item.id === linked.classId)
    : classes.data?.slice().sort((a, b) => Number(b.postCount > 0) - Number(a.postCount > 0));
  const preferredClassId = pickedClassId || shellClassId;
  const classId = (classOptions?.some((item) => item.id === preferredClassId) ? preferredClassId : classOptions?.[0]?.id) || "";
  const className = classOptions?.find((item) => item.id === classId)?.name || classId;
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
    mutationFn: ({ content, mentionUserIds, parentId, postId }: { content: string; mentionUserIds: string[]; parentId: string | undefined; postId: string }) =>
      replyDiscussionAsTeacher(portal, postId, parentId, content, mentionUserIds),
    onSuccess: async () => {
      setDraft(null);
      toast.success("Đã gửi câu trả lời.");
      await queryClient.invalidateQueries({ queryKey: discussionModerationKeys.feed(portal, classId) });
    },
  });

  const create = useMutation({
    mutationFn: ({ content, mentionUserIds, title }: { content: string; mentionUserIds: string[]; title: string }) => createDiscussionAsTeacher(portal, classId, title, content, mentionUserIds),
    onSuccess: async () => {
      toast.success("Đã đăng câu hỏi cho lớp.");
      await queryClient.invalidateQueries({ queryKey: discussionModerationKeys.feed(portal, classId) });
    },
  });

  function handleAction(action: ModerationAction) {
    if (action.kind === "delete") setPendingDelete(action);
    else moderate.mutate(action);
  }

  const people = useMentionPeople(portal, Boolean(classId), classId);
  const posts = feed.data?.items ?? [];
  const shownPosts = filterThreads(posts, filter);
  const waiting = filterThreads(posts, "open").length;
  const loading = classes.isPending || (Boolean(classId) && feed.isPending);
  // A thread deleted or gone from the feed falls back to the list.
  const openPost = opened?.classId === classId ? posts.find((post) => post.id === opened.postId) : undefined;

  return (
    <TeacherPageFrame
      // On a phone an open thread starts at the top: the heading and the class picker belong to the list.
      phoneTitle={!openPost}
      title="Thảo luận"
      description={(
        <>
          {waiting ? `${className} · ${waiting} câu hỏi chưa trả lời` : "Mở một câu hỏi để xem và trả lời. Nội dung đã ẩn chỉ giáo viên và quản trị thấy."}
          {/* Admin moderates in two places; say where the other one is. */}
          {portal === "lcms" ? <> Tin nhắn bị báo cáo nằm ở <Link component="button" onClick={() => void navigate({ href: adminPath("/chat") })} type="button" underline="hover">Quản lý chat</Link>.</> : null}
        </>
      )}
      actions={classId ? <ErgButton onClick={() => setCreating(true)} startIcon={<AddIcon />}>Tạo câu hỏi</ErgButton> : undefined}
    >
      <Box sx={{ display: { xs: openPost ? "none" : "flex", md: "flex" }, flexWrap: "wrap", gap: 2, justifyContent: "space-between" }}>
      {tabs}
      {classOptions?.length ? (
        <ErgSelect
          label="Lớp"
          onChange={(event) => setPicked({ shellClassId, classId: String(event.target.value) })}
          // Admin lists every school at once: the school name tells two "4/1" apart.
          options={classOptions.map((item) => ({ label: [item.name || item.id, item.schoolName].filter(Boolean).concat(classSize(item)).join(" · "), value: item.id }))}
          size="small"
          sx={{ maxWidth: 360 }}
          value={classId}
        />
      ) : null}
      </Box>
      {loading ? (
        <Stack spacing={2}>
          <ErgSkeleton height={160} />
          <ErgSkeleton height={160} />
        </Stack>
      ) : !classId ? (
        <ErgEmptyState icon={<ForumRoundedIcon />} title="Chưa có lớp nào" description="Bạn chưa phụ trách lớp nào có thảo luận của học viên." />
      ) : openPost ? (
        <Stack spacing={1.5}>
          <Button onClick={() => { setOpened(null); setDraft(null); }} startIcon={<ArrowBackIcon />} sx={{ alignSelf: "flex-start" }} variant="text">Tất cả câu hỏi</Button>
          <ModerationPostCard key={`${openPost.id}:${feed.dataUpdatedAt}`} draft={draft} onDraft={setDraft} sending={reply.isPending} portal={portal} post={openPost} onAction={handleAction} onReply={(postId, parentId, content, mentionUserIds) => reply.mutateAsync({ content, mentionUserIds, parentId, postId })} people={people} />
        </Stack>
      ) : posts.length ? (
        <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", "@media (min-width: 1280px)": { gridTemplateColumns: "minmax(0, 1fr) 320px" } }}>
          <Stack spacing={2} sx={{ minWidth: 0 }}>
            <Tabs aria-label="Lọc câu hỏi" onChange={(_, next: ThreadFilter) => setFilter(next)} scrollButtons={false} sx={ergChipTabsSx} value={filter} variant="scrollable">
              {FILTERS.map(({ key, label }) => <Tab key={key} label={`${label} · ${filterThreads(posts, key).length}`} value={key} />)}
            </Tabs>
            {shownPosts.map((post) => <DiscussionThreadCard key={post.id} post={post} onOpen={() => setOpened({ classId, postId: post.id })} />)}
            {shownPosts.length ? null : <ErgEmptyState icon={<ForumRoundedIcon />} title="Không có câu hỏi nào ở mục này" />}
          </Stack>
          <DiscussionSide posts={posts} />
        </Box>
      ) : (
        <ErgEmptyState icon={<ForumRoundedIcon />} title="Chưa có câu hỏi" description="Lớp này chưa có câu hỏi nào. Bấm “Tạo câu hỏi” để mở chủ đề đầu tiên cho học viên." />
      )}
      <DiscussionCreateDialog
        className={className}
        onClose={() => setCreating(false)}
        onSubmit={(title, content, mentionUserIds) => create.mutateAsync({ content, mentionUserIds, title })}
        open={creating}
        people={people}
      />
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
    </TeacherPageFrame>
  );
}

/** Figures of the loaded threads (the newest 50 of the class), so the card says so. */
function DiscussionSide({ posts }: { posts: readonly ModerationPost[] }) {
  const askers = topAskers(posts);
  const rows = [
    { label: "Học sinh hỏi", value: posts.filter((post) => !post.authorIsTeacher).length },
    { label: "Đã trả lời", value: filterThreads(posts, "answered").length },
    { label: "Chưa trả lời", value: filterThreads(posts, "open").length },
  ];
  return (
    <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
      <ErgCard title={`${posts.length} câu hỏi mới nhất`}>
        {rows.map((row) => (
          <Box key={row.label} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
            <Typography color="text.secondary" variant="body2">{row.label}</Typography>
            <Typography variant="subtitle2">{row.value}</Typography>
          </Box>
        ))}
      </ErgCard>
      {askers.length ? (
        <ErgCard flush title="Hay hỏi nhất">
          {askers.map((asker) => (
            <Box key={asker.name} sx={ergCardRowSx}>
              <ErgPersonAvatar name={asker.name} />
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap variant="subtitle2">{asker.name}</Typography>
                <Typography color="text.secondary" component="p" variant="caption">{`${asker.count} câu hỏi`}</Typography>
              </Box>
            </Box>
          ))}
        </ErgCard>
      ) : null}
    </Box>
  );
}

type TeacherView = "class" | "questions" | "support";

/** "Hỏi hệ thống": the teacher's own reports to IT; each one opens in Tin nhắn. */
function TeacherBugReports({ tabs }: { tabs: ReactNode }) {
  const navigate = useNavigate();
  const mobile = useIsMobile();
  const [reporting, setReporting] = useState(false);
  const reports = useQuery({ queryKey: chatKeys.conversations("SUPPORT"), queryFn: ({ signal }) => loadConversations("lms", { kind: "SUPPORT" }, signal) });
  const open = (id: string) => void navigate({ href: teacherPath(`/messages?conversation=${id}`) });
  return (
    <TeacherPageFrame title="Hỏi hệ thống" description="Các báo lỗi bạn đã gửi cho IT." actions={<ErgButton onClick={() => setReporting(true)}>Báo lỗi cho IT</ErgButton>}>
      {tabs}
      {reports.isPending ? <ErgSkeleton height={160} />
        : reports.isError ? <Alert action={<Button color="inherit" onClick={() => void reports.refetch()} size="small" variant="text">Thử lại</Button>} severity="error">Không thể tải báo lỗi.</Alert>
        : reports.data.length ? <ChatConversationList conversations={reports.data} hideFilters me={getAuthScope().accountId ?? ""} onSelect={open} role="TEACHER" selectedId={null} />
        : <ErgEmptyState icon={<ForumRoundedIcon />} title="Chưa có báo lỗi" description="Bấm “Báo lỗi cho IT” khi gặp lỗi hoặc cần hỗ trợ." />}
      <BugReportDialog mobile={mobile} onClose={() => setReporting(false)} onOpened={open} open={reporting} portal="lms" />
    </TeacherPageFrame>
  );
}

/** The class threads, the private questions and "Hỏi hệ thống"; notices link here with `?view=support` or `?view=questions&thread=<id>`. */
export function TeacherDiscussionModerationRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.searchStr);
  const asked = params.get("view");
  const view: TeacherView = asked === "questions" || asked === "support" ? asked : "class";
  const open = (next: TeacherView, thread = "") => {
    const search = new URLSearchParams(location.searchStr);
    search.set("view", next);
    if (thread) search.set("thread", thread);
    else search.delete("thread");
    void navigate({ href: `${location.pathname}?${search.toString()}` });
  };
  const tabs = (
    <Tabs aria-label="Thảo luận" onChange={(_, next: TeacherView) => open(next)} scrollButtons={false} sx={[ergSegmentedTabsSx, { alignSelf: "flex-start", maxWidth: "100%" }]} value={view} variant="scrollable">
      <Tab label="Với học sinh" value="class" />
      <Tab label="Học sinh hỏi riêng" value="questions" />
      <Tab label="Hỏi hệ thống" value="support" />
    </Tabs>
  );
  return view === "support" ? <TeacherBugReports tabs={tabs} />
    : view === "questions" ? <TeacherQuestionThreads onOpen={(thread) => open("questions", thread)} tabs={tabs} threadId={params.get("thread") ?? ""} />
    : <DiscussionModerationPage portal="lms" tabs={tabs} />;
}

export function AdminDiscussionModerationRoute() {
  return <DiscussionModerationPage portal="lcms" />;
}
