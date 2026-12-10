import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgSkeleton } from "@/components/erg-mui";

import {
  fetchNotificationPreferences,
  notificationQueryKeys,
  updateNotificationPreferences,
  type NotificationPreferenceResponse,
} from "../api/notification-api";
import {
  TEACHER_NOTIFICATION_PRESETS,
  TEACHER_NOTIFICATION_TOPICS,
  activeTeacherNotificationPreset,
  applyTeacherNotificationChanges,
  presetChanges,
  teacherNotificationState,
  topicChanges,
  type TeacherNotificationState,
} from "./teacher-notification-settings-model";

const PORTAL = "lms";

/** Per-teacher push switches; each change is saved at once and rolled back with a toast if the save fails. */
export function TeacherNotificationSettings() {
  const queryClient = useQueryClient();
  const queryKey = notificationQueryKeys.preferences(PORTAL);
  const preferences = useQuery({ queryKey, queryFn: () => fetchNotificationPreferences(PORTAL) });
  const save = useMutation({
    mutationFn: (next: NotificationPreferenceResponse[]) => updateNotificationPreferences({ portal: PORTAL, preferences: next }),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<NotificationPreferenceResponse[]>(queryKey);
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (_error, _next, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      toast.error("Chưa lưu được cài đặt thông báo. Vui lòng thử lại.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (preferences.isPending) return <ErgSkeleton height={160} variant="rounded" />;
  if (preferences.isError) return <Alert severity="error">Chưa tải được cài đặt thông báo.</Alert>;

  const stored = preferences.data;
  const state = teacherNotificationState(stored);
  const preset = activeTeacherNotificationPreset(state);
  const change = (changes: Partial<TeacherNotificationState>) => save.mutate(applyTeacherNotificationChanges(stored, changes));

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
        {TEACHER_NOTIFICATION_PRESETS.map((item) => (
          <Chip
            aria-pressed={preset === item.key}
            clickable
            color={preset === item.key ? "primary" : "default"}
            key={item.key}
            label={item.label}
            onClick={() => change(presetChanges(item.key))}
            variant={preset === item.key ? "filled" : "outlined"}
          />
        ))}
      </Stack>
      <Stack divider={<Divider flexItem />}>
        {TEACHER_NOTIFICATION_TOPICS.map((topic) => (
          <FormControlLabel
            control={(
              <Switch
                checked={state[topic.key]}
                onChange={(event) => change(topicChanges(topic.key, event.target.checked))}
              />
            )}
            key={topic.key}
            label={(
              <Box>
                <Typography variant="body2">{topic.label}</Typography>
                <Typography color="text.secondary" variant="caption">{topic.description}</Typography>
              </Box>
            )}
            labelPlacement="start"
            // Text takes the free width and wraps; the switch keeps its size so it stays tappable on a phone.
            sx={{ alignItems: "center", gap: 1.5, justifyContent: "space-between", minHeight: 56, mx: 0, py: 1, "& .MuiFormControlLabel-label": { flex: 1, minWidth: 0 }, "& .MuiSwitch-root": { flexShrink: 0 } }}
          />
        ))}
      </Stack>
      <Typography color="text.secondary" variant="caption">
        Tắt chỉ chặn thông báo đẩy trên thiết bị; nội dung vẫn có trong ứng dụng.
      </Typography>
    </Stack>
  );
}
