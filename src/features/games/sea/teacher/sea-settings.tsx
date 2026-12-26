import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { SEA_MODE, SEA_SIZES, sizeHint } from "@/features/games/sea/ui/sea-copy";
import { glassIconSx, glassToggleSx } from "@/features/games/teacher/host/host-styles";
import { MinutesInput } from "@/features/games/teacher/minutes-input";
import { clampDuration, DURATION_MAX, DURATION_MIN } from "@/features/games/teacher/room-settings";

export type SeaSettings = { size: number; minutes: number };

/** How many play together, and how long the match lasts; open until the teacher starts it. */
export function SeaSettingsForm({ size, minutes, onChange }: SeaSettings & { onChange: (next: SeaSettings) => void }) {
  const setMinutes = (next: number) => onChange({ size, minutes: clampDuration(next) });
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>{SEA_MODE.name}</Typography>
        <ToggleButtonGroup exclusive fullWidth size="small" aria-label="Số bạn mỗi phòng" value={size} onChange={(_, next: number | null) => next && onChange({ size: next, minutes })}>
          {SEA_SIZES.map((one) => <ToggleButton key={one} value={one} sx={glassToggleSx}>{one} bạn</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography variant="caption" component="p" sx={{ mt: 0.5, minHeight: "5em" }}>{sizeHint(size)}</Typography>
      </Box>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Thời gian chơi</Typography>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <ErgIconButton label="Bớt 1 phút" disabled={minutes <= DURATION_MIN} onClick={() => setMinutes(minutes - 1)} sx={glassIconSx}><RemoveIcon /></ErgIconButton>
          <MinutesInput variant="h3" value={minutes} onChange={setMinutes} />
          <ErgIconButton label="Thêm 1 phút" disabled={minutes >= DURATION_MAX} onClick={() => setMinutes(minutes + 1)} sx={glassIconSx}><AddIcon /></ErgIconButton>
        </Box>
        <Typography variant="caption" component="p">Hết giờ, trò chơi dừng và hiện top 5 nhiều điểm nhất.</Typography>
      </Box>
    </Box>
  );
}
