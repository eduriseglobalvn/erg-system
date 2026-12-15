import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

import { ErgButton, ErgEmptyState, ErgStatusChip } from "@/components/erg-mui";
import { useAmsRoom, useCreateAssetFromLabel } from "@/features/ams/api/ams-query";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { parseLabelToken } from "@/features/ams/labels/label-token";
import { emptyDraft, KindStep, type LabelDraft } from "@/features/ams/mobile/label-onboard-steps";
import { MobileProgress } from "@/features/ams/mobile/mobile-progress";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileChoice, monoSx } from "@/features/ams/mobile/mobile-ui";
import { MobileScanInput } from "@/features/ams/mobile/scan-input";
import { ApiClientError } from "@/lib/api-client/errors";

type Field = "serial" | "label" | "monitor";
type Condition = "good" | "worn" | "broken";
interface SeatEntry { serial?: string; label?: string; monitor?: string; condition: Condition }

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
const STATUS = { good: "deployed", worn: "deployed", broken: "in_repair" } as const;
const ERRORS: Record<string, string> = {
  AMS_SERIAL_DUPLICATE: "Serial này đã có trong hệ thống. Kiểm tra lại serial hoặc để trống.",
  AMS_SEAT_TAKEN: "Bàn này đã có máy khác.",
  AMS_LABEL_LINKED: "Tem này đã gắn máy khác.",
};
const blank: SeatEntry = { condition: "good" };

/** M19: book the machines of one room seat by seat; each seat is saved to the server on its own. */
export function MobileOnboardRoomView({ roomId }: { roomId: string }) {
  const query = useAmsRoom(roomId);
  const create = useCreateAssetFromLabel();
  const [idx, setIdx] = useState(0);
  const [kind, setKind] = useState<LabelDraft>(emptyDraft);
  const [entries, setEntries] = useState<Record<number, SeatEntry>>({});
  const [editing, setEditing] = useState<Field | null>(null);
  const [error, setError] = useState("");

  return (
    <AmsQueryState query={query}>
      {(room) => {
        const seat = room.seats[idx];
        if (!seat) return <ErgEmptyState description="Phòng này chưa có sơ đồ bàn." title="Chưa có bàn" />;
        const entry = entries[seat.seatNo] ?? blank;
        const taken = seat.assetIds.length > 0;
        const patch = (p: Partial<SeatEntry>) => setEntries((all) => ({ ...all, [seat.seatNo]: { ...entry, ...p } }));
        const go = (to: number) => { setIdx(Math.max(0, Math.min(room.seats.length - 1, to))); setEditing(null); setError(""); };
        const doneCount = room.seats.filter((s) => s.assetIds.length > 0).length;
        const canSave = Boolean(entry.label && kind.categoryId && kind.model.trim());
        const save = () => {
          setError("");
          const monitor = entry.monitor?.trim();
          const input = {
            categoryId: kind.categoryId, model: kind.model.trim(), serial: entry.serial?.trim() ?? "", schoolId: room.schoolId, roomId: room.id,
            seatNo: seat.seatNo, status: STATUS[entry.condition], accessories: monitor ? [{ kind: "monitor" as const, serial: monitor }] : [],
          };
          create.mutate({ token: entry.label!, input }, {
            onSuccess: () => go(idx + 1),
            onError: (e) => setError(ERRORS[e instanceof ApiClientError ? e.code : ""] ?? "Chưa lưu được máy, thử lại."),
          });
        };
        const scanned = (field: Field, code: string) => {
          const value = field === "label" ? parseLabelToken(code) : code;
          if (!value) return setError("Đây không phải tem AMS");
          setError("");
          patch({ [field]: value });
          setEditing(null);
        };
        return (
          <>
            <MobileTopBar backTo={`/ams/m/school/${room.schoolId}`} subtitle={`Đã có máy ${doneCount} / ${room.seats.length}`} title={`Nhập máy · ${room.name}`} />
            <MobileProgress done={doneCount} label="Tiến độ nhập phòng" total={room.seats.length} />
            <Box sx={{ mt: 1.5 }} />
            <KindStep draft={kind} patch={(p) => setKind((d) => ({ ...d, ...p }))} />
            <MobileCard>
              <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, mb: 1 }}>
                <IconButton aria-label="Bàn trước" disabled={idx === 0} onClick={() => go(idx - 1)} sx={{ height: 44, width: 44 }}><ChevronLeftRoundedIcon /></IconButton>
                <Box sx={{ flex: 1, textAlign: "center" }}>
                  <Typography variant="h5">Bàn {seat.seatNo}</Typography>
                  {taken ? <ErgStatusChip label="Đã có máy" tone="success" /> : null}
                </Box>
                <IconButton aria-label="Bàn sau" disabled={idx === room.seats.length - 1} onClick={() => go(idx + 1)} sx={{ height: 44, width: 44 }}><ChevronRightRoundedIcon /></IconButton>
              </Box>
              {taken ? null : FIELDS.map(({ field, title }) => (
                <Box key={field} sx={{ borderTop: "1px solid", borderColor: "divider", py: 1 }}>
                  <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minHeight: 44 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2">{title}</Typography>
                      <Typography color="text.secondary" noWrap sx={entry[field] ? monoSx : undefined} variant="caption">{entry[field] ?? "Chưa quét"}</Typography>
                    </Box>
                    {entry[field] ? <ErgStatusChip label="Đã quét" tone="success" /> : null}
                    <ErgButton aria-label={`Quét ${title}`} onClick={() => setEditing(field)} sx={{ minHeight: 44 }} variant="outlined">Quét</ErgButton>
                  </Box>
                  {editing === field ? (
                    <Box sx={{ mt: 1 }}>
                      <MobileScanInput kind={field === "serial" ? "serial" : "label"} label={title} onCode={(code) => scanned(field, code)} />
                    </Box>
                  ) : null}
                </Box>
              ))}
            </MobileCard>
            {taken ? null : (
              <MobileCard title="Tình trạng lúc ghi nhận">
                <Box sx={{ mt: 1 }}><MobileChoice onChange={(condition) => patch({ condition })} options={CONDITIONS} value={entry.condition} /></Box>
              </MobileCard>
            )}
            {error ? <Typography color="error" role="alert" sx={{ mb: 1.5 }} variant="body2">{error}</Typography> : null}
            {taken ? null : (
              <>
                {canSave ? null : <Typography color="text.secondary" sx={{ mb: 1.5, textAlign: "center" }} variant="caption">Chọn loại máy, nhập model và quét tem trước khi lưu.</Typography>}
                <ErgButton disabled={!canSave} fullWidth loading={create.isPending} onClick={save} sx={{ minHeight: 48, mb: 1 }} variant="contained">Lưu bàn này</ErgButton>
              </>
            )}
            <ErgButton fullWidth onClick={() => go(idx + 1)} sx={{ minHeight: 48 }} variant="outlined">Bàn kế</ErgButton>
          </>
        );
      }}
    </AmsQueryState>
  );
}
