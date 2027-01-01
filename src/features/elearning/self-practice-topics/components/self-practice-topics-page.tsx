import AutoStoriesRoundedIcon from "@mui/icons-material/AutoStoriesRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ErgTextField } from "@/components/erg-mui";
import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import {
  loadSelfPracticeTopics,
  selfPracticeTopicKeys,
  setSelfPracticeTopicsVisible,
  type SelfPracticeTopic,
} from "@/features/elearning/self-practice-topics/api/self-practice-topics-api";
import { filterSelfPracticeTopics, groupSelfPracticeTopics, visibleCount } from "@/features/elearning/self-practice-topics/self-practice-topic-groups";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { useMyAccess } from "@/platform/auth/access/my-access";

const t = ergEnterpriseTokens;

interface ToggleRowProps {
  label: string;
  meta: string;
  topics: readonly SelfPracticeTopic[];
  level: 0 | 1 | 2;
  pending: boolean;
  onToggle: (topicIds: string[], visible: boolean) => void;
  /** Module rows fold their topics away. */
  expanded?: boolean;
  onExpand?: () => void;
}

function ToggleRow({ label, meta, topics, level, pending, onToggle, expanded, onExpand }: ToggleRowProps) {
  const shown = visibleCount(topics);
  const all = shown === topics.length;
  // A topic with nothing published to practise: the switch is kept for later, but students get nothing from it now.
  const empty = level === 2 && topics[0]?.questionCount === 0;
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: "center", borderTop: level ? 1 : 0, borderColor: t.color.divider, pl: 2 + level * 3, pr: 2, py: 1 }}
    >
      {onExpand ? (
        <ErgIconButton aria-expanded={expanded} label={`${expanded ? "Thu gọn" : "Mở"} ${label}`} onClick={onExpand} size="small">
          <ExpandMoreRoundedIcon fontSize="small" sx={{ transform: expanded ? "none" : "rotate(-90deg)" }} />
        </ErgIconButton>
      ) : null}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant={level === 2 ? "body2" : "subtitle2"} noWrap sx={{ color: empty ? "text.secondary" : undefined }}>{label}</Typography>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {empty ? "Chưa có câu để ôn: học sinh chưa ôn được chủ đề này" : level === 2 ? meta : `${meta} · đang hiện ${shown}/${topics.length} chủ đề`}
        </Typography>
      </Box>
      {level < 2 && shown > 0 && !all ? <ErgStatusChip dot={false} label="Một phần" tone="warning" /> : null}
      <Switch
        checked={all}
        disabled={pending}
        slotProps={{ input: { "aria-label": `Hiện ${label} trong Tự ôn` } }}
        onChange={(event) => onToggle(topics.map((topic) => topic.topicId), event.target.checked)}
      />
    </Stack>
  );
}

const topicMeta = (topics: readonly SelfPracticeTopic[]) => {
  const questions = topics.reduce((sum, topic) => sum + topic.questionCount, 0);
  const parts = topics.reduce((sum, topic) => sum + topic.partCount, 0);
  return `${questions} câu · ${parts} phần`;
};

/** BUG-050: admins choose which curriculum topics students see in Tự ôn. */
export function AdminSelfPracticeTopicsRoute() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  // Modules start folded: a subject has dozens of topics, and the module row already says how many are on.
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const topics = useQuery({
    queryKey: selfPracticeTopicKeys.all,
    queryFn: ({ signal }) => loadSelfPracticeTopics(signal),
  });
  const canManage = useMyAccess().canButton("admin.self_practice", "manage");
  const toggle = useMutation({
    mutationFn: ({ topicIds, visible }: { topicIds: string[]; visible: boolean }) => setSelfPracticeTopicsVisible(topicIds, visible),
    onSuccess: async (_, { topicIds, visible }) => {
      toast.success(`${visible ? "Đã hiện" : "Đã ẩn"} ${topicIds.length} chủ đề trong Tự ôn của học sinh.`);
      await queryClient.invalidateQueries({ queryKey: selfPracticeTopicKeys.all });
    },
  });
  const onToggle = (topicIds: string[], visible: boolean) => toggle.mutate({ topicIds, visible });
  const searching = Boolean(search.trim());
  const subjects = groupSelfPracticeTopics(filterSelfPracticeTopics(topics.data ?? [], search));
  const flip = (id: string) => setOpen((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ErgPageHeader
        title="Chủ đề tự ôn"
        description="Chọn chủ đề học sinh được tự ôn. Chủ đề bị tắt sẽ ẩn khỏi màn Tự ôn và không thể bắt đầu làm. Số câu là câu của bài luyện tập đã xuất bản trong chủ đề; bài kiểm tra không tính."
      />
      {topics.isPending ? (
        <Stack spacing={2}>
          <ErgSkeleton height={56} />
          <ErgSkeleton height={240} />
        </Stack>
      ) : topics.isError ? (
        <ErgEmptyState icon={<AutoStoriesRoundedIcon />} title="Không tải được danh sách chủ đề" description="Vui lòng tải lại trang." />
      ) : !topics.data.length ? (
        <ErgEmptyState icon={<AutoStoriesRoundedIcon />} title="Chưa có chủ đề nào" description="Khi khung chương trình có chủ đề, bạn có thể bật hoặc tắt chúng ở đây." />
      ) : (
        <Stack spacing={2}>
          <ErgTextField
            size="small"
            label="Tìm chủ đề"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ maxWidth: 360 }}
          />
          {!subjects.length ? <ErgEmptyState icon={<AutoStoriesRoundedIcon />} title="Không có chủ đề khớp" description="Thử từ khoá khác." /> : null}
          {subjects.map((subject) => (
            <Box key={subject.id} sx={{ bgcolor: "background.paper", border: 1, borderColor: t.color.divider, borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
              <ToggleRow label={subject.name} meta={topicMeta(subject.topics)} topics={subject.topics} level={0} pending={toggle.isPending || !canManage} onToggle={onToggle} />
              {subject.modules.map((module) => {
                // A search shows its matches without another click.
                const expanded = searching || open.has(module.id);
                return (
                  <Box key={module.id}>
                    <ToggleRow label={module.name} meta={topicMeta(module.topics)} topics={module.topics} level={1} pending={toggle.isPending || !canManage} onToggle={onToggle} expanded={expanded} onExpand={searching ? undefined : () => flip(module.id)} />
                    {expanded ? module.topics.map((topic) => (
                      <ToggleRow
                        key={topic.topicId}
                        label={topic.topicName || topic.topicId}
                        meta={topicMeta([topic])}
                        topics={[topic]}
                        level={2}
                        pending={toggle.isPending || !canManage}
                        onToggle={onToggle}
                      />
                    )) : null}
                  </Box>
                );
              })}
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
