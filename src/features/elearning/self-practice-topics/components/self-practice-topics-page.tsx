import AutoStoriesRoundedIcon from "@mui/icons-material/AutoStoriesRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import {
  loadSelfPracticeTopics,
  selfPracticeTopicKeys,
  setSelfPracticeTopicsVisible,
  type SelfPracticeTopic,
} from "@/features/elearning/self-practice-topics/api/self-practice-topics-api";
import { groupSelfPracticeTopics, visibleCount } from "@/features/elearning/self-practice-topics/self-practice-topic-groups";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const t = ergEnterpriseTokens;

interface ToggleRowProps {
  label: string;
  meta: string;
  topics: readonly SelfPracticeTopic[];
  level: 0 | 1 | 2;
  pending: boolean;
  onToggle: (topicIds: string[], visible: boolean) => void;
}

function ToggleRow({ label, meta, topics, level, pending, onToggle }: ToggleRowProps) {
  const shown = visibleCount(topics);
  const all = shown === topics.length;
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ alignItems: "center", borderTop: level ? 1 : 0, borderColor: t.color.divider, pl: 2 + level * 3, pr: 2, py: 1 }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant={level === 2 ? "body2" : "subtitle2"} noWrap>{label}</Typography>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {level === 2 ? meta : `${meta} · đang hiện ${shown}/${topics.length} chủ đề`}
        </Typography>
      </Box>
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
  const topics = useQuery({
    queryKey: selfPracticeTopicKeys.all,
    queryFn: ({ signal }) => loadSelfPracticeTopics(signal),
  });
  const toggle = useMutation({
    mutationFn: ({ topicIds, visible }: { topicIds: string[]; visible: boolean }) => setSelfPracticeTopicsVisible(topicIds, visible),
    onSuccess: async (_, { topicIds, visible }) => {
      toast.success(`${visible ? "Đã hiện" : "Đã ẩn"} ${topicIds.length} chủ đề trong Tự ôn của học sinh.`);
      await queryClient.invalidateQueries({ queryKey: selfPracticeTopicKeys.all });
    },
  });
  const onToggle = (topicIds: string[], visible: boolean) => toggle.mutate({ topicIds, visible });
  const subjects = groupSelfPracticeTopics(topics.data ?? []);

  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ErgPageHeader
        title="Tự ôn"
        description="Chọn chủ đề học sinh được tự ôn. Chủ đề bị tắt sẽ ẩn khỏi màn Tự ôn và không thể bắt đầu làm."
      />
      {topics.isPending ? (
        <Stack spacing={2}>
          <ErgSkeleton height={56} />
          <ErgSkeleton height={240} />
        </Stack>
      ) : topics.isError ? (
        <ErgEmptyState icon={<AutoStoriesRoundedIcon />} title="Không tải được danh sách chủ đề" description="Vui lòng tải lại trang." />
      ) : !subjects.length ? (
        <ErgEmptyState icon={<AutoStoriesRoundedIcon />} title="Chưa có chủ đề nào" description="Khi khung chương trình có chủ đề, bạn có thể bật hoặc tắt chúng ở đây." />
      ) : (
        <Stack spacing={2}>
          {subjects.map((subject) => (
            <Box key={subject.id} sx={{ bgcolor: "background.paper", border: 1, borderColor: t.color.divider, borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
              <ToggleRow label={subject.name} meta={topicMeta(subject.topics)} topics={subject.topics} level={0} pending={toggle.isPending} onToggle={onToggle} />
              {subject.modules.map((module) => (
                <Box key={module.id}>
                  <ToggleRow label={module.name} meta={topicMeta(module.topics)} topics={module.topics} level={1} pending={toggle.isPending} onToggle={onToggle} />
                  {module.topics.map((topic) => (
                    <ToggleRow
                      key={topic.topicId}
                      label={topic.topicName || topic.topicId}
                      meta={topicMeta([topic])}
                      topics={[topic]}
                      level={2}
                      pending={toggle.isPending}
                      onToggle={onToggle}
                    />
                  ))}
                </Box>
              ))}
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
