import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { TEACHER_TYPES } from "@/features/employee-management/lib/teacher-type";
import type { TeacherType } from "@/features/employee-management/types/employee-management";
import { timekeepingTeachingApi } from "../../api/timekeeping-teaching-api";
import { exportTeachingExcel } from "../domain/teaching-excel";

type Person = { label: string; value: string; type: TeacherType };
type Props = {
  initialTeacherId?: string;
  initialType?: TeacherType;
  onClose: () => void;
  people: readonly Person[];
  rosterFailed: boolean;
  schoolId?: string;
  schoolName: string;
  year: number;
};

/** «Xuất Excel»: the year and school come from the page filters; here one picks the teacher type and, optionally, people. */
export function TeachingExportDialog({ initialTeacherId, initialType, onClose, people, rosterFailed, schoolId, schoolName, year }: Props) {
  const [type, setType] = useState(initialType);
  const [ids, setIds] = useState(() => {
    const known = people.find((p) => p.value === initialTeacherId);
    return initialTeacherId && (!initialType || !known || known.type === initialType) ? [initialTeacherId] : [];
  });
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);

  // An id the list cannot name yet (still loading, or it failed) is still what gets exported, so it stays visible.
  const selected = ids.map((id) => people.find((p) => p.value === id) ?? { label: "Giáo viên đã chọn", value: id, type: undefined });
  // Titles and file name follow the chosen people when they are all of one type; an unnamed person has none.
  const peopleType = selected.every((p) => p.type === selected[0]?.type) ? selected[0]?.type : undefined;
  const changeType = (next: string) => {
    const nextType = next ? (next as TeacherType) : undefined;
    setType(nextType);
    setEmpty(false);
    if (nextType) setIds(ids.filter((id) => people.find((p) => p.value === id)?.type === nextType));
  };
  const submit = async () => {
    setBusy(true);
    setEmpty(false);
    const result = await exportTeachingExcel(() => timekeepingTeachingApi.adminExport(year, schoolId, type), { year, type: peopleType ?? type, teachers: selected });
    setBusy(false);
    if (result === "saved") onClose();
    else setEmpty(result === "empty");
  };

  return (
    <ErgDialog
      actions={
        <>
          <ErgButton disabled={busy} onClick={onClose} variant="text">Huỷ</ErgButton>
          <ErgButton loading={busy} onClick={() => void submit()} variant="contained">Xuất Excel</ErgButton>
        </>
      }
      description={`File gồm cả năm ${year} · ${schoolName}.`}
      onClose={busy ? undefined : onClose}
      open
      title="Xuất Excel công tiết dạy"
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
        <ErgSelect label="Loại giáo viên" onChange={(event) => changeType(event.target.value)} options={[{ label: "Tất cả", value: "" }, ...TEACHER_TYPES]} slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true, SelectDisplayProps: { "aria-label": "Loại giáo viên" } } }} value={type ?? ""} />
        <Autocomplete
          disableCloseOnSelect
          multiple
          noOptionsText="Không có giáo viên"
          onChange={(_, value) => { setIds(value.map((p) => p.value)); setEmpty(false); }}
          isOptionEqualToValue={(a, b) => a.value === b.value}
          getOptionKey={(option) => option.value}
          options={people.filter((p) => !type || p.type === type)}
          renderInput={(params) => (
            <ErgTextField
              {...params}
              helperText={rosterFailed ? "Không tải được danh sách giáo viên; vẫn xuất được theo loại." : "Không chọn ai = tất cả giáo viên thuộc loại đã chọn."}
              label="Giáo viên"
            />
          )}
          value={selected}
        />
        {empty ? <Alert severity="info">Không có tiết nào để xuất</Alert> : null}
      </Box>
    </ErgDialog>
  );
}
