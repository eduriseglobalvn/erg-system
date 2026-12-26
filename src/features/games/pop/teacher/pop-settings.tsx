import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { POP_MODE } from "@/features/games/pop/ui/pop-copy";
import { TEAM_SIZES } from "@/features/games/teacher/host/host-room";
import { glassIconSx, glassToggleSx } from "@/features/games/teacher/host/host-styles";
import { MinutesInput } from "@/features/games/teacher/minutes-input";
import { clampDuration, DURATION_MAX, DURATION_MIN } from "@/features/games/teacher/room-settings";

export type PopSettings = { teamSize: number; minutes: number };

/** How many players a table and how long; open until the teacher starts the match. */
export function PopSettingsForm({ settings, onChange }: { settings: PopSettings; onChange: (next: PopSettings) => void }) {
  const { teamSize, minutes } = settings;
  const setMinutes = (next: number) => onChange({ ...settings, minutes: clampDuration(next) });
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Số bạn mỗi bàn</Typography>
        <ToggleButtonGroup exclusive fullWidth size="small" aria-label="Số bạn mỗi bàn" value={teamSize} onChange={(_, next: number | null) => next && onChange({ ...settings, teamSize: next })}>
          {TEAM_SIZES.map((size) => <ToggleButton key={size} value={size} sx={glassToggleSx}>Bàn {size} bạn</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography variant="caption" component="p" sx={{ mt: 0.5 }}>{POP_MODE.hint} Lớp lẻ thì có bàn nhiều hoặc ít hơn một bạn.</Typography>
      </Box>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Thời gian chơi</Typography>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <ErgIconButton label="Bớt 1 phút" disabled={minutes <= DURATION_MIN} onClick={() => setMinutes(minutes - 1)} sx={glassIconSx}><RemoveIcon /></ErgIconButton>
          <MinutesInput variant="h3" value={minutes} onChange={setMinutes} />
          <ErgIconButton label="Thêm 1 phút" disabled={minutes >= DURATION_MAX} onClick={() => setMinutes(minutes + 1)} sx={glassIconSx}><AddIcon /></ErgIconButton>
        </Box>
        <Typography variant="caption" component="p">Mỗi hiệp dài 100 giây: 30 giây trả lời ở trạm, 70 giây trong mê cung. 10 phút là 6 hiệp.</Typography>
      </Box>
    </Box>
  );
}
