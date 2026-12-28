import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import type { SchoolClass } from "@/features/lcms/school-management/types/school-management-types";

/** Renames one class; students, assignments and history stay with it. */
export function SchoolClassRenameDialog({
  classroom,
  existingNames,
  onClose,
  onRename,
  saving,
}: {
  classroom: SchoolClass;
  existingNames: string[];
  onClose: () => void;
  onRename: (name: string) => Promise<unknown>;
  saving: boolean;
}) {
  const [name, setName] = useState(classroom.name);
  const trimmed = name.trim();
  const taken = trimmed.toLowerCase() !== classroom.name.trim().toLowerCase() && existingNames.some((item) => item.trim().toLowerCase() === trimmed.toLowerCase());
  const unchanged = trimmed === classroom.name.trim();

  return (
    <ErgDialog
      actions={
        <>
          <Button disabled={saving} onClick={onClose} variant="text">Hủy</Button>
          <ErgButton disabled={!trimmed || taken || unchanged} loading={saving} onClick={() => void onRename(trimmed).then(onClose)}>Lưu tên mới</ErgButton>
        </>
      }
      onClose={onClose}
      open
      title={`Đổi tên lớp ${classroom.name}`}
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <ErgTextField
          autoFocus
          error={taken}
          helperText={taken ? "Trường đã có lớp tên này." : "Học sinh, bài đã giao và lịch sử của lớp giữ nguyên."}
          label="Tên lớp"
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
      </Stack>
    </ErgDialog>
  );
}

/** Moves the students of one or more classes into another class; the emptied classes are archived, not deleted. */
export function SchoolClassMergeDialog({
  classes,
  onClose,
  onMerge,
  saving,
}: {
  classes: SchoolClass[];
  onClose: () => void;
  onMerge: (targetClassId: string, sourceClassIds: string[]) => Promise<unknown>;
  saving: boolean;
}) {
  const [targetId, setTargetId] = useState("");
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const target = classes.find((classroom) => classroom.id === targetId);
  const sources = classes.filter((classroom) => sourceIds.includes(classroom.id));
  const moved = sources.reduce((sum, classroom) => sum + classroom.studentCount, 0);

  function pickTarget(id: string) {
    setTargetId(id);
    setSourceIds((current) => current.filter((item) => item !== id));
  }
  function toggleSource(id: string) {
    setSourceIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <ErgDialog
      actions={
        <>
          <Button disabled={saving} onClick={onClose} variant="text">Hủy</Button>
          <ErgButton color="error" disabled={!target || !sources.length} loading={saving} onClick={() => void onMerge(targetId, sourceIds).then(onClose)}>
            Gộp lớp
          </ErgButton>
        </>
      }
      onClose={onClose}
      open
      title="Gộp lớp"
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <ErgTextField
          label="Lớp nhận học sinh"
          onChange={(event) => pickTarget(event.target.value)}
          select
          slotProps={{ select: { SelectDisplayProps: { "aria-label": "Lớp nhận học sinh" } } }}
          value={targetId}
        >
          {classes.map((classroom) => <MenuItem key={classroom.id} value={classroom.id}>{classroom.name} ({classroom.studentCount} học sinh)</MenuItem>)}
        </ErgTextField>
        <div>
          <Typography sx={{ mb: 0.5 }} variant="subtitle2">Các lớp gộp vào</Typography>
          <Stack sx={{ border: 1, borderColor: "divider", borderRadius: 1, maxHeight: 240, overflow: "auto", px: 1.5, py: 0.5 }}>
            {classes.filter((classroom) => classroom.id !== targetId).map((classroom) => (
              <FormControlLabel
                control={<Checkbox checked={sourceIds.includes(classroom.id)} onChange={() => toggleSource(classroom.id)} size="small" />}
                key={classroom.id}
                label={`${classroom.name} (${classroom.studentCount} học sinh)`}
              />
            ))}
          </Stack>
        </div>
        {target && sources.length ? (
          <Alert severity="warning">
            {moved} học sinh của {sources.map((classroom) => classroom.name).join(", ")} chuyển sang lớp {target.name}, sĩ số mới là {target.studentCount + moved}.
            {" "}{sources.length} lớp cũ được lưu trữ, không xóa: sổ đầu bài, điểm danh và công dạy của giáo viên ở lớp cũ giữ nguyên. Không tự tách lại được, nên hãy kiểm tra kỹ trước khi gộp.
          </Alert>
        ) : (
          <Typography color="text.secondary" variant="body2">Chọn lớp nhận và ít nhất một lớp gộp vào.</Typography>
        )}
      </Stack>
    </ErgDialog>
  );
}
