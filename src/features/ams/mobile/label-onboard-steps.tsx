import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgStatusChip, ErgTextField } from "@/components/erg-mui";
import { useAmsCategories, useAmsRooms, useAmsSchools } from "@/features/ams/api/ams-query";
import { MobileCard, MobileChoice, monoSx } from "@/features/ams/mobile/mobile-ui";
import { MobileScanInput } from "@/features/ams/mobile/scan-input";

export type LabelStatus = "deployed" | "in_repair" | "in_stock";
export interface LabelDraft {
  categoryId: string;
  model: string;
  serial: string;
  monitor: string;
  keyboard: string;
  mouse: string;
  schoolId: string;
  roomId: string;
  seatNo: string;
  status: LabelStatus;
}
export const emptyDraft: LabelDraft = { categoryId: "", model: "", serial: "", monitor: "", keyboard: "", mouse: "", schoolId: "", roomId: "", seatNo: "", status: "deployed" };

export const seatInvalid = (seatNo: string) => seatNo.trim() !== "" && !/^[1-9]\d*$/.test(seatNo.trim());

interface StepProps { draft: LabelDraft; patch: (p: Partial<LabelDraft>) => void }
type SerialField = "serial" | "monitor" | "keyboard" | "mouse";
const SERIALS: Array<{ field: SerialField; title: string }> = [
  { field: "serial", title: "Serial máy" },
  { field: "monitor", title: "Màn hình" },
  { field: "keyboard", title: "Bàn phím" },
  { field: "mouse", title: "Chuột" },
];
const STATUSES: Array<{ value: LabelStatus; label: string }> = [
  { value: "deployed", label: "Đang dùng" },
  { value: "in_repair", label: "Đang sửa" },
  { value: "in_stock", label: "Trong kho" },
];

export function KindStep({ draft, patch }: StepProps) {
  const categories = useAmsCategories().data ?? [];
  return (
    <MobileCard title="Loại máy">
      <MobileChoice onChange={(categoryId) => patch({ categoryId })} options={categories.map((c) => ({ value: c.id, label: c.name }))} value={draft.categoryId} />
      <ErgTextField fullWidth label="Model" onChange={(e) => patch({ model: e.target.value })} sx={{ mt: 2 }} value={draft.model} />
    </MobileCard>
  );
}

export function SerialStep({ draft, patch }: StepProps) {
  const [editing, setEditing] = useState<SerialField | null>(null);
  return (
    <MobileCard title="Serial (không bắt buộc)">
      {SERIALS.map(({ field, title }) => (
        <Box key={field} sx={{ borderTop: "1px solid", borderColor: "divider", py: 1, "&:first-of-type": { borderTop: 0 } }}>
          <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minHeight: 44 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle2">{title}</Typography>
              <Typography color="text.secondary" noWrap sx={draft[field] ? monoSx : undefined} variant="caption">{draft[field] || "Chưa quét"}</Typography>
            </Box>
            {draft[field] ? <ErgStatusChip label="Đã quét" tone="success" /> : null}
            <ErgButton aria-label={`Quét ${title}`} onClick={() => setEditing(field)} sx={{ minHeight: 44 }} variant="outlined">Quét</ErgButton>
          </Box>
          {editing === field ? (
            <Box sx={{ mt: 1 }}>
              <MobileScanInput kind="serial" label={title} onCode={(code) => { patch({ [field]: code }); setEditing(null); }} />
            </Box>
          ) : null}
        </Box>
      ))}
    </MobileCard>
  );
}

export function PlaceStep({ draft, patch }: StepProps) {
  const schools = useAmsSchools().data ?? [];
  const rooms = useAmsRooms(draft.schoolId).data ?? [];
  return (
    <>
      <MobileCard title="Trường">
        <MobileChoice onChange={(schoolId) => patch({ schoolId, roomId: "", seatNo: "" })} options={schools.map((s) => ({ value: s.id, label: s.name }))} value={draft.schoolId} />
      </MobileCard>
      {draft.schoolId ? (
        <MobileCard title="Phòng máy">
          <MobileChoice onChange={(roomId) => patch(roomId ? { roomId } : { roomId, seatNo: "" })} options={[{ value: "", label: "Chưa có phòng" }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]} value={draft.roomId} />
          <ErgTextField disabled={!draft.roomId} error={seatInvalid(draft.seatNo)} fullWidth helperText={seatInvalid(draft.seatNo) ? "Số máy phải là số nguyên dương." : undefined} label="Số máy" onChange={(e) => patch({ seatNo: e.target.value })} slotProps={{ htmlInput: { inputMode: "numeric" } }} sx={{ mt: 2 }} value={draft.seatNo} />
        </MobileCard>
      ) : null}
    </>
  );
}

export function StatusStep({ draft, patch }: StepProps) {
  return (
    <MobileCard title="Tình trạng">
      <MobileChoice onChange={(status) => patch({ status })} options={STATUSES} value={draft.status} />
    </MobileCard>
  );
}
