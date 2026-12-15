import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

import { ErgButton, ErgEmptyState, ErgStatusChip } from "@/components/erg-mui";
import { useAmsRoom } from "@/features/ams/api/ams-query";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { MobileProgress } from "@/features/ams/mobile/mobile-progress";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileChoice, monoSx } from "@/features/ams/mobile/mobile-ui";
import { MobileScanInput } from "@/features/ams/mobile/scan-input";

type Field = "serial" | "label" | "monitor";
type Condition = "good" | "worn" | "broken";
interface SeatEntry { serial?: string; label?: string; monitor?: string; condition: Condition; missing?: boolean; extra?: boolean; done?: boolean }

const FIELDS: Array<{ field: Field; title: string }> = [
  { field: "serial", title: "Serial trên máy" },
  { field: "label", title: "Tem vừa dán" },
  { field: "monitor", title: "Màn hình" },
];
const CONDITIONS: Array<{ value: Condition; label: string }> = [
  { value: "good", label: "Tốt" },
  { value: "worn", label: "Trầy, cũ" },
  { value: "broken", label: "Hỏng" },
];
const blank: SeatEntry = { condition: "good" };

export function MobileOnboardRoomView({ roomId }: { roomId: string }) {
  const query = useAmsRoom(roomId);
  const [idx, setIdx] = useState(0);
  // shortcut: reconciliation stays on the phone; no per-seat reconcile endpoint exists yet (onboardAssets only creates assets).
  const [entries, setEntries] = useState<Record<number, SeatEntry>>({});
  const [editing, setEditing] = useState<{ field: Field; manual: boolean } | null>(null);

  return (
    <AmsQueryState query={query}>
      {(room) => {
        const seat = room.seats[idx];
        if (!seat) return <ErgEmptyState description="Phòng này chưa có sơ đồ bàn." title="Chưa có bàn" />;
        const entry = entries[seat.seatNo] ?? blank;
        const patch = (p: Partial<SeatEntry>) => setEntries((all) => ({ ...all, [seat.seatNo]: { ...entry, ...p } }));
        const go = (to: number) => { setIdx(Math.max(0, Math.min(room.seats.length - 1, to))); setEditing(null); };
        const doneCount = Object.values(entries).filter((e) => e.done).length;
        const complete = () => { patch({ done: true }); go(idx + 1); };
        return (
          <>
            <MobileTopBar backTo={`/ams/m/school/${room.schoolId}`} subtitle={`Đã đối chiếu ${doneCount} / ${room.seats.length}`} title={`Nhập máy · ${room.name}`} />
            <MobileProgress done={doneCount} label="Tiến độ đối chiếu phòng" total={room.seats.length} />
            <Box sx={{ mt: 1.5 }} />
            <MobileCard>
              <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, mb: 1 }}>
                <IconButton aria-label="Bàn trước" disabled={idx === 0} onClick={() => go(idx - 1)} sx={{ height: 44, width: 44 }}><ChevronLeftRoundedIcon /></IconButton>
                <Box sx={{ flex: 1, textAlign: "center" }}>
                  <Typography variant="h5">Bàn {seat.seatNo}</Typography>
                  {entry.missing ? <ErgStatusChip label="Ghi thiếu" tone="warning" /> : null}
                  {entry.extra ? <ErgStatusChip label="Máy ngoài danh sách" tone="info" /> : null}
                </Box>
                <IconButton aria-label="Bàn sau" disabled={idx === room.seats.length - 1} onClick={() => go(idx + 1)} sx={{ height: 44, width: 44 }}><ChevronRightRoundedIcon /></IconButton>
              </Box>
              {FIELDS.map(({ field, title }) => (
                <Box key={field} sx={{ borderTop: "1px solid", borderColor: "divider", py: 1 }}>
                  <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minHeight: 44 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2">{title}</Typography>
                      <Typography color="text.secondary" noWrap sx={entry[field] ? monoSx : undefined} variant="caption">{entry[field] ?? "Chưa quét"}</Typography>
                    </Box>
                    {entry[field] ? <ErgStatusChip label="Đã quét" tone="success" /> : null}
                    <ErgButton aria-label={`Quét ${title}`} onClick={() => setEditing({ field, manual: false })} sx={{ minHeight: 44 }} variant="outlined">Quét</ErgButton>
                  </Box>
                  {editing?.field === field ? (
                    <Box sx={{ mt: 1 }}>
                      <MobileScanInput kind={field === "serial" ? "serial" : "label"} label={title} onCode={(code) => { patch({ [field]: code, missing: false }); setEditing(null); }} useCamera={!editing.manual} />
                    </Box>
                  ) : null}
                </Box>
              ))}
            </MobileCard>
            <MobileCard title="Tình trạng lúc ghi nhận">
              <Box sx={{ mt: 1 }}><MobileChoice onChange={(condition) => patch({ condition })} options={CONDITIONS} value={entry.condition} /></Box>
            </MobileCard>
            <MobileCard title="Gặp trường hợp lạ">
              {([
                ["Serial không có trong danh sách", "Thêm máy", () => { patch({ extra: true }); setEditing({ field: "serial", manual: true }); }],
                ["Bàn trống, không có máy", "Ghi thiếu", () => patch({ missing: true })],
                ["Tem serial mờ, không quét được", "Gõ tay", () => setEditing({ field: "serial", manual: true })],
              ] as const).map(([text, label, run]) => (
                <Box key={label} sx={{ alignItems: "center", display: "flex", gap: 1, minHeight: 48 }}>
                  <Typography sx={{ flex: 1 }} variant="body2">{text}</Typography>
                  <ErgButton onClick={run} sx={{ flexShrink: 0, minHeight: 44 }} variant="outlined">{label}</ErgButton>
                </Box>
              ))}
            </MobileCard>
            <Typography color="text.secondary" sx={{ mb: 1.5, textAlign: "center" }} variant="caption">Làm được khi mất mạng. Xong phòng thì cả phòng chuyển Đã đối chiếu.</Typography>
            <ErgButton fullWidth onClick={complete} sx={{ minHeight: 48, mb: 1 }} variant="contained">Lưu bàn này, sang bàn kế</ErgButton>
            <ErgButton fullWidth onClick={() => go(idx + 1)} sx={{ minHeight: 48 }} variant="outlined">Bỏ qua bàn này</ErgButton>
          </>
        );
      }}
    </AmsQueryState>
  );
}
