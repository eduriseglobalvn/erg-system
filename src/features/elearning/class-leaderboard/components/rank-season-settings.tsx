import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

import { isPlatformAdmin } from "@/features/rbac/lib/can";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { toast } from "sonner";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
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
import { eggOdds, speciesName, speciesShare, YEAR_SPECIES } from "@/features/elearning/student-pet/pet-model";
import { useMinuteClock } from "@/features/elearning/student-tier/components/student-game-banner";
import type { RankEventKind } from "@/lib/api/generated/graphql";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const cardSx = { bgcolor: "background.paper", border: 1, borderColor: t.color.divider, borderRadius: `${t.radius.card}px`, display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)", p: 2 } as const;

/** What each event kind multiplies; the server caps every multiplier at 3. */
export const EVENT_KINDS: Record<RankEventKind, { label: string; factor: string; hint: string }> = {
  XP: { label: "Nhân XP xếp hạng", factor: "Hệ số XP", hint: "XP cộng được nhân theo hệ số. Hệ số 1 là sự kiện chỉ để thông báo." },
  EGG_LEGEND: { label: "Trứng: tăng tỷ lệ Huyền thoại", factor: "Hệ số tỷ lệ Huyền thoại", hint: "Trứng ngẫu nhiên mua trong sự kiện: tỷ lệ Huyền thoại 2% nhân hệ số (×2 là 4%), phần tăng lấy từ nhóm Thường. Trứng mua trước đó không đổi." },
  EGG_SPEED: { label: "Trứng: ấp nhanh", factor: "Hệ số độ ấm", hint: "Mỗi bài làm trong sự kiện cộng cho trứng số độ bằng hệ số thay vì 1° (×2 là ấp nhanh gấp đôi; số lẻ được làm tròn, ×1,5 thành 2°). EXP của PET không đổi." },
  EGG_SPECIES: { label: "Trứng: tuần lễ một loài", factor: "Hệ số ưu tiên loài", hint: "Trứng mua trong sự kiện dễ có loài được chọn hơn theo hệ số, so với các loài cùng độ hiếm. Trứng mua trước đó không đổi." },
};
const KIND_OPTIONS = (Object.keys(EVENT_KINDS) as RankEventKind[]).map((value) => ({ value, label: EVENT_KINDS[value].label }));
const SPECIES_OPTIONS = YEAR_SPECIES.map((s) => ({ value: s.key, label: s.name }));
const NEW_EVENT = { title: "", note: "", startsAt: "", endsAt: "", multiplier: "1.5", kind: "XP" as RankEventKind, species: "" };

const MAX_FACTOR = 3;
const vi = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

/** What a factor comes to on the server (PetEngine.odds, draw and Event.sped), so the admin sees the real rate before saving. */
export function eventEffect(kind: RankEventKind, factor: number, species: string): string {
  if (!(factor >= 1 && factor <= MAX_FACTOR)) return "Hệ số phải từ 1 đến 3.";
  if (factor === 1) return "Hệ số 1 chỉ để thông báo, không có buff.";
  if (kind === "XP") return `100 XP được cộng thành ${vi(Math.round(100 * factor))} XP. XP bị trừ giữ nguyên.`;
  if (kind === "EGG_SPEED") {
    const degrees = Math.round(factor);
    return degrees > 1 ? `Mỗi bài làm trứng ấm thêm ${degrees}° thay vì 1°.` : "Mức này chưa có tác dụng: mỗi bài vẫn là 1°. Chọn từ 1,5 trở lên.";
  }
  if (kind === "EGG_LEGEND") {
    const [from, to] = [eggOdds(), eggOdds(factor)];
    return `Trứng ngẫu nhiên: Huyền thoại ${vi(from.S)}% → ${vi(to.S)}%, Thường ${vi(from.C)}% → ${vi(to.C)}%. Hiếm ${vi(from.B)}% và Sử thi ${vi(from.A)}% giữ nguyên.`;
  }
  const [from, to] = [speciesShare(species), speciesShare(species, factor)];
  if (from === null || to === null) return "Chọn loài để xem tỷ lệ.";
  return `Trong trứng cùng độ hiếm: ${speciesName(species)} ${vi(from)}% → ${vi(to)}%.`;
}

const eventState = (event: { startsAt: string; endsAt: string }, now: number) =>
  (now >= Date.parse(event.endsAt) ? "Đã kết thúc" : now >= Date.parse(event.startsAt) ? "Đang diễn ra" : "Sắp diễn ra");

/** `datetime-local` value (local wall clock) → ISO offset string in Vietnam time, as the server expects. */
export function localToVnIso(value: string) {
  return value ? `${value}:00+07:00` : "";
}

/** dd/MM/yyyy, 24 h: native date inputs follow the browser locale and showed mm/dd/yyyy. */
const pickerValue = (value: string) => (value ? dayjs(value) : null);

/** Admin "Mùa & sự kiện": rank-reset dates (start of a new season with 5 placement games), XP events and PET egg events. */
/** Events are set by whoever runs e-learning for the tenant; a new season and the pause stay with the system administrator (server rule). */
const ADMIN_ONLY = "Chỉ Quản trị hệ thống đổi được phần này.";

export function RankSeasonSettings({ portal }: { portal: GraphQlPortal }) {
  const sysAdmin = isPlatformAdmin();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: classLeaderboardKeys.settings(portal), queryFn: ({ signal }) => loadRankSettings(portal, signal) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: classLeaderboardKeys.settings(portal) });
  const [reset, setReset] = useState({ startsOn: "", name: "", announcement: "" });
  const [event, setEvent] = useState(NEW_EVENT);
  const now = useMinuteClock();
  const [asking, setAsking] = useState<{ kind: "reset" | "event"; key: string; name: string } | null>(null);

  const addReset = useMutation({
    mutationFn: () => saveRankReset(portal, { startsOn: reset.startsOn, name: reset.name || null, announcement: reset.announcement || null }),
    onSuccess: async () => { toast.success("Đã đặt ngày đặt lại bậc."); setReset({ startsOn: "", name: "", announcement: "" }); await refresh(); },
  });
  const removeReset = useMutation({ mutationFn: (startsOn: string) => deleteRankReset(portal, startsOn), onSuccess: refresh });
  const addEvent = useMutation({
    mutationFn: () => saveRankEvent(portal, {
      title: event.title,
      note: event.note || null,
      startsAt: localToVnIso(event.startsAt),
      endsAt: localToVnIso(event.endsAt),
      multiplier: Number(event.multiplier),
      kind: event.kind,
      species: event.kind === "EGG_SPECIES" ? event.species : null,
    }),
    onSuccess: async () => { toast.success("Đã lưu sự kiện."); setEvent(NEW_EVENT); await refresh(); },
  });
  const removeEvent = useMutation({ mutationFn: (id: string) => deleteRankEvent(portal, id), onSuccess: refresh });
  const pause = useMutation({
    mutationFn: ({ scope, paused }: { scope: "RANK" | "PET"; paused: boolean }) => setRankPause(portal, scope, paused),
    onSuccess: refresh,
  });

  if (settings.isPending) return <ErgSkeleton height={240} />;
  const data = settings.data;
  const factor = Number(event.multiplier);
  const factorOk = factor >= 1 && factor <= MAX_FACTOR;

  return (
    <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
    <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } }}>
      <Alert severity="info" sx={{ gridColumn: "1 / -1" }}>Các cài đặt ở tab này áp dụng cho toàn hệ thống (mọi trường, mọi lớp), không theo lớp đang xem.</Alert>
      <Box sx={cardSx}>
        <Typography variant="subtitle1">Mở sự kiện</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Sự kiện nhân XP xếp hạng hoặc tác động lên trứng PET, hệ số 1–3. Học sinh, giáo viên và admin thấy banner khi sự kiện sắp và đang diễn ra.
        </Typography>
        {data?.events.length ? data.events.map((item) => (
          <Stack key={item.id} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2">{`${item.title} · ${EVENT_KINDS[item.kind].label}${item.species ? ` (${speciesName(item.species)})` : ""} · ×${item.multiplier.toLocaleString("vi-VN")}`}</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>{`${eventState(item, now)} · ${formatDateTimeVi(item.startsAt)} → ${formatDateTimeVi(item.endsAt)}`}</Typography>
              {item.note ? <Typography variant="caption" sx={{ color: "text.secondary" }}>{item.note}</Typography> : null}
            </Box>
            <Button variant="text" color="error" size="small" disabled={removeEvent.isPending} onClick={() => setAsking({ kind: "event", key: item.id, name: item.title ? `sự kiện "${item.title}"` : "sự kiện này" })}>Xoá</Button>
          </Stack>
        )) : <Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa có sự kiện nào.</Typography>}
        <ErgSelect label="Loại sự kiện" name="kind" options={KIND_OPTIONS} size="small" value={event.kind} onChange={(e) => setEvent({ ...event, kind: e.target.value as RankEventKind })} />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>{EVENT_KINDS[event.kind].hint}</Typography>
        {event.kind === "EGG_SPECIES" ? <ErgSelect label="Loài được ưu tiên" name="species" options={SPECIES_OPTIONS} size="small" value={event.species} onChange={(e) => setEvent({ ...event, species: e.target.value })} /> : null}
        <ErgTextField label="Tên sự kiện" size="small" value={event.title} onChange={(e) => setEvent({ ...event, title: e.target.value })} />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <DateTimePicker ampm={false} format="DD/MM/YYYY HH:mm" label="Bắt đầu" onChange={(next) => setEvent({ ...event, startsAt: next?.isValid() ? next.format("YYYY-MM-DDTHH:mm") : "" })} slotProps={{ textField: { fullWidth: true, name: "startsAt", size: "small" } }} value={pickerValue(event.startsAt)} />
          <DateTimePicker ampm={false} format="DD/MM/YYYY HH:mm" label="Kết thúc" onChange={(next) => setEvent({ ...event, endsAt: next?.isValid() ? next.format("YYYY-MM-DDTHH:mm") : "" })} slotProps={{ textField: { fullWidth: true, name: "endsAt", size: "small" } }} value={pickerValue(event.endsAt)} />
        </Stack>
        <ErgTextField label={EVENT_KINDS[event.kind].factor} type="number" size="small" value={event.multiplier} onChange={(e) => setEvent({ ...event, multiplier: e.target.value })} slotProps={{ htmlInput: { min: 1, max: MAX_FACTOR, step: 0.5 } }} helperText={eventEffect(event.kind, factor, event.species)} error={!factorOk} />
        <ErgTextField label="Ghi chú cho học sinh" size="small" multiline minRows={2} value={event.note} onChange={(e) => setEvent({ ...event, note: e.target.value })} />
        <Box>
          <Button variant="outlined" disabled={!event.title || !event.startsAt || !event.endsAt || !factorOk || (event.kind === "EGG_SPECIES" && !event.species) || addEvent.isPending} onClick={() => addEvent.mutate()}>Lưu sự kiện</Button>
        </Box>
      </Box>
      <Box sx={cardSx}>
        <Typography variant="subtitle1">Đặt lại bậc xếp hạng (mùa mới)</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Từ ngày đặt lại, mỗi học sinh đấu 5 bài xếp hạng (đạt từ 80% câu đúng là thắng): 5 thắng lên 1 bậc, 4 giữ nguyên, 2–3 tụt 1 bậc, 0–1 tụt 2 bậc.
        </Typography>
        {data?.resets.length ? data.resets.map((item) => (
          <Stack key={item.startsOn} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2">{`${inputDateToVi(item.startsOn)}${item.name ? ` · ${item.name}` : ""}`}</Typography>
              {item.announcement ? <Typography variant="caption" sx={{ color: "text.secondary" }}>{item.announcement}</Typography> : null}
            </Box>
            {sysAdmin ? <Button variant="text" color="error" size="small" disabled={removeReset.isPending} onClick={() => setAsking({ kind: "reset", key: item.startsOn, name: `lần đặt lại hạng ${inputDateToVi(item.startsOn)}` })}>Xoá</Button> : null}
          </Stack>
        )) : <Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa đặt ngày nào.</Typography>}
        {sysAdmin ? (
          <>
        <DatePicker format="DD/MM/YYYY" label="Ngày đặt lại" onChange={(next) => setReset({ ...reset, startsOn: next?.isValid() ? next.format("YYYY-MM-DD") : "" })} slotProps={{ textField: { fullWidth: true, name: "startsOn", size: "small" } }} value={pickerValue(reset.startsOn)} />
        <ErgTextField label="Tên mùa (tuỳ chọn)" size="small" value={reset.name} onChange={(e) => setReset({ ...reset, name: e.target.value })} />
        <ErgTextField label="Thông báo cho học sinh" size="small" multiline minRows={2} value={reset.announcement} onChange={(e) => setReset({ ...reset, announcement: e.target.value })} />
        <Box>
          <Button variant="outlined" disabled={!reset.startsOn || addReset.isPending} onClick={() => addReset.mutate()}>Lưu ngày đặt lại</Button>
        </Box>
          </>
        ) : <Typography variant="caption" sx={{ color: "text.secondary" }}>{ADMIN_ONLY}</Typography>}
      </Box>
      <Box sx={{ ...cardSx, gridColumn: "1 / -1" }}>
        <Typography variant="subtitle1">Tạm đóng (mùa thi)</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Khi đóng, học sinh không được cộng hay bị trừ gì (kể cả bỏ bài, nộp trễ). Mở lại không truy thu phần thời gian đã đóng.
        </Typography>
        <FormControlLabel
          control={<Switch checked={Boolean(data?.rankPaused)} disabled={pause.isPending || !sysAdmin} onChange={(_, paused) => pause.mutate({ scope: "RANK", paused })} />}
          label="Tạm đóng Xếp hạng (ẩn bảng xếp hạng, ngừng cộng/trừ XP)"
        />
        <FormControlLabel
          control={<Switch checked={Boolean(data?.petPaused)} disabled={pause.isPending || !sysAdmin} onChange={(_, paused) => pause.mutate({ scope: "PET", paused })} />}
          label="Tạm đóng PET (ẩn PET, trứng không nở, PET không đói)"
        />
        {sysAdmin ? null : <Typography variant="caption" sx={{ color: "text.secondary" }}>{ADMIN_ONLY}</Typography>}
      </Box>
    </Box>
    <ErgConfirmDialog
      confirmLabel="Xoá"
      description="Áp dụng cho toàn hệ thống và không hoàn tác được. Muốn dùng lại thì phải tạo mới."
      destructive
      loading={removeReset.isPending || removeEvent.isPending}
      onCancel={() => setAsking(null)}
      onConfirm={() => { if (asking) (asking.kind === "reset" ? removeReset : removeEvent).mutate(asking.key, { onSettled: () => setAsking(null) }); }}
      open={asking !== null}
      title={`Xoá ${asking?.name ?? ""}?`}
    />
    </LocalizationProvider>
  );
}
