import Typography from "@mui/material/Typography";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import type { ShiftConfig } from "../../api/timekeeping-types";
import { stopShiftWarning } from "./shift-model";

type StopShiftDialogProps = { shift: ShiftConfig; loading?: boolean; error?: string | null; onCancel: () => void; onConfirm: () => void };

/** Asked before a running shift is switched off, from the list or from the edit dialog. */
export function StopShiftDialog({ error, loading, onCancel, onConfirm, shift }: StopShiftDialogProps) {
  return (
    <ErgConfirmDialog confirmLabel="Tắt ca" description={stopShiftWarning(shift)} loading={loading} onCancel={onCancel} onConfirm={onConfirm} open title={`Tắt ${shift.name}?`}>
      {error ? <Typography color="error" role="alert" sx={{ mt: 2 }} variant="body2">{error}</Typography> : null}
    </ErgConfirmDialog>
  );
}
