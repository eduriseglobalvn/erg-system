import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import type { ClimbRoom } from "@/features/games/climb/teacher/climb-room";
import { MODES, TEAM_SIZES, type ClimbMode } from "@/features/games/teacher/host/host-room";
import { glassIconSx, glassToggleSx } from "@/features/games/teacher/host/host-styles";
import { MAP_NAMES } from "@/features/games/climb/ui/map-names";
import { clampDuration, DURATION_MAX, DURATION_MIN } from "@/features/games/teacher/room-settings";

export type ClimbSettings = Pick<ClimbRoom, "mode" | "teamSize" | "minutes"> & { map?: MapId };

/** Mode, length and (when the game has maps) first map of the match; open until the teacher starts it. */
export function HostSettings({ settings, modes = Object.keys(MODES) as ClimbMode[], onChange }: { settings: ClimbSettings; modes?: readonly ClimbMode[]; onChange: (next: ClimbSettings) => void }) {
  const { mode, teamSize, map, minutes } = settings;
  const setMinutes = (next: number) => onChange({ ...settings, minutes: clampDuration(next) });
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Chế độ chơi</Typography>
        <ToggleButtonGroup exclusive fullWidth size="small" aria-label="Chế độ chơi" value={mode} onChange={(_, next: ClimbMode | null) => next && onChange({ ...settings, mode: next })}>
          {modes.map((id) => <ToggleButton key={id} value={id} sx={glassToggleSx}>{MODES[id].name}</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography variant="caption" component="p" sx={{ mt: 0.5, minHeight: "3em" }}>{MODES[mode].hint}</Typography>
        {mode === "TEAM" && (
          <ToggleButtonGroup exclusive fullWidth size="small" aria-label="Số bạn mỗi đội" value={teamSize} onChange={(_, next: number | null) => next && onChange({ ...settings, teamSize: next })} sx={{ mt: 0.5 }}>
            {TEAM_SIZES.map((size) => <ToggleButton key={size} value={size} sx={glassToggleSx}>Đội {size} bạn</ToggleButton>)}
          </ToggleButtonGroup>
        )}
      </Box>
      <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Thời gian chơi</Typography>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <ErgIconButton label="Bớt 1 phút" disabled={minutes <= DURATION_MIN} onClick={() => setMinutes(minutes - 1)} sx={glassIconSx}><RemoveIcon /></ErgIconButton>
          <Typography variant="h3" component="p" aria-live="polite">{minutes} phút</Typography>
          <ErgIconButton label="Thêm 1 phút" disabled={minutes >= DURATION_MAX} onClick={() => setMinutes(minutes + 1)} sx={glassIconSx}><AddIcon /></ErgIconButton>
        </Box>
        <Typography variant="caption" component="p">Hết giờ, trò chơi dừng và hiện top 5.</Typography>
      </Box>
      {map && <Box>
        <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Màn đầu tiên</Typography>
        <ToggleButtonGroup exclusive fullWidth size="small" aria-label="Màn đầu tiên" value={map} onChange={(_, next: MapId | null) => next && onChange({ ...settings, map: next })}>
          {(Object.keys(MAP_NAMES) as MapId[]).map((id) => <ToggleButton key={id} value={id} sx={glassToggleSx}>{MAP_NAMES[id]}</ToggleButton>)}
        </ToggleButtonGroup>
      </Box>}
    </Box>
  );
}
