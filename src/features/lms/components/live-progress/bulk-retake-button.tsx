import { useState } from "react";
import ReplayOutlinedIcon from "@mui/icons-material/ReplayOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import { toast } from "sonner";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { retakeRefusal } from "@/features/lms/components/live-progress/retake-refusal";
import { useGrantRetake } from "@/features/lms/api/lms-live-progress-api";
import type { StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";

/**
 * Kiểm tra: chọn một hay vài em đã nộp để làm lại (BUG-024). Mỗi em một lệnh như nút trong ngăn chi tiết;
 * máy chủ vẫn tự từ chối em chưa hết lượt hay đang làm.
 */
export function BulkRetakeButton({ assignmentId, rows, size }: { assignmentId: string; rows: StudentProgressRow[]; size?: "small" | "medium" }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const retake = useGrantRetake(assignmentId);
  const handedIn = rows.filter((row) => row.status === "completed");
  if (!handedIn.length) return null;

  const toggle = (id: string) => setPicked((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const allPicked = picked.size === handedIn.length;
  const close = () => { setOpen(false); setPicked(new Set()); };
  const confirm = async () => {
    setBusy(true);
    const ids = [...picked];
    const results = await Promise.allSettled(ids.map((id) => retake.mutateAsync(id)));
    setBusy(false);
    const refused = ids.flatMap((id, index) => {
      const result = results[index];
      return result.status === "rejected" ? [{ id, reason: retakeRefusal(result.reason) }] : [];
    });
    const granted = ids.length - refused.length;
    if (granted) toast.success(`${granted} em được làm thêm 1 lần. Lần nộp mới sẽ tính điểm.`);
    for (const reason of new Set(refused.map((item) => item.reason))) {
      const names = refused.filter((item) => item.reason === reason).map(({ id }) => handedIn.find((row) => row.id === id)?.name ?? id).join(", ");
      toast.error(`Không cho làm lại được: ${names}. ${reason}`);
    }
    close();
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} size={size} startIcon={<ReplayOutlinedIcon />} variant="outlined">
        Cho làm lại
      </Button>
      <ErgConfirmDialog
        confirmDisabled={!picked.size}
        confirmLabel={picked.size ? `Cho ${picked.size} em làm lại` : "Cho làm lại"}
        description="Chọn các em được làm thêm 1 lần. Bài cũ vẫn lưu trong lịch sử, điểm tính theo lần nộp mới nhất."
        loading={busy}
        onCancel={close}
        onConfirm={() => void confirm()}
        open={open}
        title="Cho học sinh làm lại?"
      >
        <Box sx={{ display: "grid", mt: 1.5, maxHeight: 320, overflow: "auto" }}>
          <FormControlLabel
            control={<Checkbox checked={allPicked} indeterminate={picked.size > 0 && !allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(handedIn.map((row) => row.id)))} />}
            label={`Chọn tất cả (${handedIn.length} em đã nộp)`}
          />
          {handedIn.map((row) => (
            <FormControlLabel key={row.id} control={<Checkbox checked={picked.has(row.id)} onChange={() => toggle(row.id)} />} label={row.name} />
          ))}
        </Box>
      </ErgConfirmDialog>
    </>
  );
}
