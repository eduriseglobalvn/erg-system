import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { formatDateTimeVi, inputDateToVi } from "@/domain/formatters/format-date";
import {
  classLeaderboardKeys,
  deleteRankEvent,
  deleteRankReset,
  loadRankSettings,
  saveRankEvent,
  saveRankReset,
  setRankPause,
} from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const cardSx = { bgcolor: "background.paper", border: 1, borderColor: t.color.divider, borderRadius: `${t.radius.card}px`, display: "grid", gap: 1.5, p: 2 } as const;

/** `datetime-local` value (local wall clock) → ISO offset string in Vietnam time, as the server expects. */
export function localToVnIso(value: string) {
  return value ? `${value}:00+07:00` : "";
}

/** Admin "Mùa & sự kiện": rank-reset dates (start of a new season with 5 placement games) and XP events. */
export function RankSeasonSettings({ portal }: { portal: GraphQlPortal }) {
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: classLeaderboardKeys.settings(portal), queryFn: ({ signal }) => loadRankSettings(portal, signal) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: classLeaderboardKeys.settings(portal) });
  const [reset, setReset] = useState({ startsOn: "", name: "", announcement: "" });
  const [event, setEvent] = useState({ title: "", note: "", startsAt: "", endsAt: "", multiplier: "1.5" });

  const addReset = useMutation({
    mutationFn: () => saveRankReset(portal, { startsOn: reset.startsOn, name: reset.name || null, announcement: reset.announcement || null }),
    onSuccess: async () => { toast.success("Đã đặt ngày reset rank."); setReset({ startsOn: "", name: "", announcement: "" }); await refresh(); },
  });
  const removeReset = useMutation({ mutationFn: (startsOn: string) => deleteRankReset(portal, startsOn), onSuccess: refresh });
  const addEvent = useMutation({
    mutationFn: () => saveRankEvent(portal, {
      title: event.title,
      note: event.note || null,
      startsAt: localToVnIso(event.startsAt),
      endsAt: localToVnIso(event.endsAt),
      multiplier: Number(event.multiplier) || 1,
    }),
    onSuccess: async () => { toast.success("Đã lưu sự kiện."); setEvent({ title: "", note: "", startsAt: "", endsAt: "", multiplier: "1.5" }); await refresh(); },
  });
  const removeEvent = useMutation({ mutationFn: (id: string) => deleteRankEvent(portal, id), onSuccess: refresh });
  const pause = useMutation({
    mutationFn: ({ scope, paused }: { scope: "RANK" | "PET"; paused: boolean }) => setRankPause(portal, scope, paused),
    onSuccess: refresh,
  });

  if (settings.isPending) return <ErgSkeleton height={240} />;
  const data = settings.data;

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" } }}>
      <Box sx={{ ...cardSx, gridColumn: "1 / -1" }}>
        <Typography variant="subtitle1">Tạm đóng (mùa thi)</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Khi đóng, học sinh không được cộng hay bị trừ gì (kể cả bỏ bài, nộp trễ). Mở lại không truy thu phần thời gian đã đóng.
        </Typography>
        <FormControlLabel
          control={<Switch checked={Boolean(data?.rankPaused)} disabled={pause.isPending} onChange={(_, paused) => pause.mutate({ scope: "RANK", paused })} />}
          label="Tạm đóng Xếp hạng (ẩn bảng xếp hạng, ngừng cộng/trừ XP)"
        />
        <FormControlLabel
          control={<Switch checked={Boolean(data?.petPaused)} disabled={pause.isPending} onChange={(_, paused) => pause.mutate({ scope: "PET", paused })} />}
          label="Tạm đóng PET (ẩn PET, trứng không nở, PET không đói)"
        />
      </Box>
      <Box sx={cardSx}>
        <Typography variant="subtitle1">Reset rank (mùa mới)</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Từ ngày reset, mỗi học sinh đấu 5 bài xếp hạng (đạt từ 80% câu đúng là thắng): 5 thắng lên 1 bậc, 4 giữ nguyên, 2–3 tụt 1 bậc, 0–1 tụt 2 bậc.
        </Typography>
        {data?.resets.length ? data.resets.map((item) => (
          <Stack key={item.startsOn} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2">{`${inputDateToVi(item.startsOn)}${item.name ? ` · ${item.name}` : ""}`}</Typography>
              {item.announcement ? <Typography variant="caption" sx={{ color: "text.secondary" }}>{item.announcement}</Typography> : null}
            </Box>
            <Button variant="text" color="error" size="small" disabled={removeReset.isPending} onClick={() => removeReset.mutate(item.startsOn)}>Xoá</Button>
          </Stack>
        )) : <Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa đặt ngày reset nào.</Typography>}
        <ErgTextField label="Ngày reset" type="date" size="small" value={reset.startsOn} onChange={(e) => setReset({ ...reset, startsOn: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
        <ErgTextField label="Tên mùa (tuỳ chọn)" size="small" value={reset.name} onChange={(e) => setReset({ ...reset, name: e.target.value })} />
        <ErgTextField label="Thông báo cho học sinh" size="small" multiline minRows={2} value={reset.announcement} onChange={(e) => setReset({ ...reset, announcement: e.target.value })} />
        <Box>
          <Button variant="outlined" disabled={!reset.startsOn || addReset.isPending} onClick={() => addReset.mutate()}>Đặt ngày reset</Button>
        </Box>
      </Box>
      <Box sx={cardSx}>
        <Typography variant="subtitle1">Sự kiện</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Trong thời gian sự kiện, XP cộng được nhân theo hệ số (1–3). Hệ số 1 là sự kiện chỉ để thông báo.
        </Typography>
        {data?.events.length ? data.events.map((item) => (
          <Stack key={item.id} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2">{`${item.title} · ×${item.multiplier.toLocaleString("vi-VN")}`}</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>{`${formatDateTimeVi(item.startsAt)} → ${formatDateTimeVi(item.endsAt)}`}</Typography>
              {item.note ? <Typography variant="caption" sx={{ color: "text.secondary" }}>{item.note}</Typography> : null}
            </Box>
            <Button variant="text" color="error" size="small" disabled={removeEvent.isPending} onClick={() => removeEvent.mutate(item.id)}>Xoá</Button>
          </Stack>
        )) : <Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa có sự kiện nào.</Typography>}
        <ErgTextField label="Tên sự kiện" size="small" value={event.title} onChange={(e) => setEvent({ ...event, title: e.target.value })} />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <ErgTextField label="Bắt đầu" type="datetime-local" size="small" fullWidth value={event.startsAt} onChange={(e) => setEvent({ ...event, startsAt: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
          <ErgTextField label="Kết thúc" type="datetime-local" size="small" fullWidth value={event.endsAt} onChange={(e) => setEvent({ ...event, endsAt: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
        </Stack>
        <ErgTextField label="Hệ số XP" type="number" size="small" value={event.multiplier} onChange={(e) => setEvent({ ...event, multiplier: e.target.value })} slotProps={{ htmlInput: { min: 1, max: 3, step: 0.1 } }} />
        <ErgTextField label="Ghi chú cho học sinh" size="small" multiline minRows={2} value={event.note} onChange={(e) => setEvent({ ...event, note: e.target.value })} />
        <Box>
          <Button variant="outlined" disabled={!event.title || !event.startsAt || !event.endsAt || addEvent.isPending} onClick={() => addEvent.mutate()}>Lưu sự kiện</Button>
        </Box>
      </Box>
    </Box>
  );
}
