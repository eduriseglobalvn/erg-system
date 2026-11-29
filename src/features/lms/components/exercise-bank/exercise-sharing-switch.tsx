import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";

import type { Exercise } from "./exercise-bank-model";
import type { ExerciseBankController } from "./use-exercise-bank-controller";

/** Only the owner shares or unshares; other teachers' and system exercises show nothing. */
export function ExerciseSharingSwitch({ controller, exercise }: { controller: ExerciseBankController; exercise: Exercise }) {
  if (exercise.source !== "teacher") return null;
  return (
    <FormControlLabel
      control={<Switch size="small" checked={Boolean(exercise.shared)} disabled={controller.saving} onChange={() => void controller.toggleSharing(exercise)} />}
      label="Chia sẻ với giáo viên khác"
      slotProps={{ typography: { variant: "caption" } }}
      sx={{ m: 0, justifyContent: "space-between", gap: 1 }}
      labelPlacement="start"
    />
  );
}
