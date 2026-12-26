import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { isShiftReplaced, useSaveShift } from "../../api/timekeeping-config-query";
import type { ShiftConfig } from "../../api/timekeeping-types";
import { hhmm } from "../../components/punch/punch-format";
import { unitsVi } from "../../components/my-timesheet/timesheet-summary";
import { requestErrorText } from "../../components/requests/request-model";
import { ShiftDialog } from "./shift-dialog";
import { daysOf, formToShiftCommand, shiftToForm } from "./shift-model";
import { StopShiftDialog } from "./stop-shift-dialog";

type Editing = { shift?: ShiftConfig } | null;

/** Company shifts, the same for every school. One switched-on shift per weekday (the server answers 409 otherwise). */
export function ShiftsPanel({ shifts }: { shifts: readonly ShiftConfig[] }) {
  const save = useSaveShift();
  const [editing, setEditing] = useState<Editing>(null);
  const [stopping, setStopping] = useState<ShiftConfig | null>(null);
  const items = [...shifts].sort((a, b) => (a.weekdays?.[0] ?? 8) - (b.weekdays?.[0] ?? 8) || (a.startTime ?? "").localeCompare(b.startTime ?? ""));
  const setActive = (shift: ShiftConfig, active: boolean) =>
    save.mutate(
      { id: shift.id, body: formToShiftCommand({ ...shiftToForm(shift), active }) },
      {
        onSuccess: () => { toast.success(active ? `Đã bật ${shift.name}` : `Đã tắt ${shift.name}`); setStopping(null); },
        // The confirm dialog still holds the old row; close it so the message shows over the reloaded list.
        onError: (failure) => { if (isShiftReplaced(failure)) setStopping(null); },
      },
    );
  const error = save.isError ? requestErrorText(save.error) : null;
  const list = (rows: ShiftConfig[]) =>
    rows.length === 0 ? null : (
      <Box component="ul" sx={{ border: 1, borderColor: "divider", borderRadius: 2, listStyle: "none", m: 0, p: 0 }}>
        {rows.map((shift) => (
          <Box component="li" key={shift.id} sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between", p: 2, "&:last-child": { borderBottom: 0 } }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2">{shift.name}</Typography>
              <Typography color="text.secondary" variant="body2">{`${hhmm(shift.startTime)} – ${hhmm(shift.endTime)} · ${unitsVi(shift.workUnits)} công`}</Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.75 }}>
                {daysOf(shift).map((day) => <ErgStatusChip dot={false} key={day.value} label={day.label} />)}
              </Box>
            </Box>
            <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
              <FormControlLabel
                control={<Switch checked={Boolean(shift.active)} disabled={save.isPending} onChange={(_, on) => { save.reset(); if (on) setActive(shift, true); else setStopping(shift); }} slotProps={{ input: { "aria-label": `${shift.active ? "Đang áp dụng" : "Đã tắt"} ${shift.name}` } }} />}
                label={shift.active ? "Đang áp dụng" : "Đã tắt"}
                sx={{ mr: 0 }}
              />
              <ErgButton aria-label={`Sửa ${shift.name}`} onClick={() => setEditing({ shift })} variant="text">Sửa</ErgButton>
            </Box>
          </Box>
        ))}
      </Box>
    );

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <ErgButton onClick={() => setEditing({})} startIcon={<AddIcon />} variant="outlined">Thêm ca</ErgButton>
      </Box>
      {error && !stopping ? <Alert onClose={() => save.reset()} severity="error">{error}</Alert> : null}
      {items.length === 0 ? (
        <ErgEmptyState description="Thêm ca để nhân sự có giờ vào, giờ ra và số công mỗi ngày." title="Chưa có ca làm việc" />
      ) : (
        <>
          {list(items.filter((shift) => shift.active))}
          {items.some((shift) => !shift.active) ? (
            <>
              <Typography color="text.secondary" component="h3" variant="subtitle2">Đã tắt</Typography>
              {list(items.filter((shift) => !shift.active))}
            </>
          ) : null}
        </>
      )}
      {editing ? <ShiftDialog onClose={() => setEditing(null)} shift={editing.shift} shifts={shifts} /> : null}
      {stopping ? (
        <StopShiftDialog error={error} loading={save.isPending} onCancel={() => { save.reset(); setStopping(null); }} onConfirm={() => setActive(stopping, false)} shift={stopping} />
      ) : null}
    </Box>
  );
}
