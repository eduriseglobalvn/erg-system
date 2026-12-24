import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { TEAM_SIZES } from "@/features/games/teacher/host/host-room";
import { glassIconSx, glassToggleSx } from "@/features/games/teacher/host/host-styles";
import { MinutesInput } from "@/features/games/teacher/minutes-input";
import { clampDuration, DURATION_MAX, DURATION_MIN } from "@/features/games/teacher/room-settings";
import { TOWN_MODES } from "@/features/games/town/ui/town-copy";

export type TownMode = keyof typeof TOWN_MODES;
export type TownSettings = { mode: TownMode; teamSize: number; minutes: number };

/** Alone or at tables, how many players a table, and how long; open until the teacher starts the match. */
export function TownSettingsForm({ settings, onChange }: { settings: TownSettings; onChange: (next: TownSettings) => void }) {
  const { mode, teamSize, minutes } = settings;
  const setMinutes = (next: number) => onChange({ ...settings, minutes: clampDuration(next) });
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Chế độ chơi</Typography>
        <ToggleButtonGroup exclusive fullWidth size="small" aria-label="Chế độ chơi" value={mode} onChange={(_, next: TownMode | null) => next && onChange({ ...settings, mode: next })}>
          {(Object.keys(TOWN_MODES) as TownMode[]).map((id) => <ToggleButton key={id} value={id} sx={glassToggleSx}>{TOWN_MODES[id].name}</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography variant="caption" component="p" sx={{ mt: 0.5, minHeight: "3em" }}>{TOWN_MODES[mode].hint}</Typography>
        {mode === "TEAM" && (
          <ToggleButtonGroup exclusive fullWidth size="small" aria-label="Số bạn mỗi bàn" value={teamSize} onChange={(_, next: number | null) => next && onChange({ ...settings, teamSize: next })} sx={{ mt: 0.5 }}>
            {TEAM_SIZES.map((size) => <ToggleButton key={size} value={size} sx={glassToggleSx}>Bàn {size} bạn</ToggleButton>)}
          </ToggleButtonGroup>
        )}
      </Box>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Thời gian chơi</Typography>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <ErgIconButton label="Bớt 1 phút" disabled={minutes <= DURATION_MIN} onClick={() => setMinutes(minutes - 1)} sx={glassIconSx}><RemoveIcon /></ErgIconButton>
          <MinutesInput variant="h3" value={minutes} onChange={setMinutes} />
          <ErgIconButton label="Thêm 1 phút" disabled={minutes >= DURATION_MAX} onClick={() => setMinutes(minutes + 1)} sx={glassIconSx}><AddIcon /></ErgIconButton>
        </Box>
        <Typography variant="caption" component="p">Hết giờ, trò chơi dừng và hiện top 5 giàu nhất.</Typography>
      </Box>
    </Box>
  );
}
