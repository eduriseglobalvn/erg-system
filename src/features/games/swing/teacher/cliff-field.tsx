import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { MODES, rankGroups, type ClimbMode, type RoomClimber } from "@/features/games/teacher/host/host-room";
import { groupColor } from "@/features/games/teacher/host/host-styles";
import { Monkey } from "@/features/games/swing/teacher/monkey";
import { cliffScale } from "@/features/games/swing/teacher/read-swing-room";

/** Names under the cliff are staggered over this many rows, so a whole class fits. */
const NAME_ROWS = 3;

const byName = (a: RoomClimber, b: RoomClimber) => a.name.localeCompare(b.name, "vi");

type CliffFieldProps = { mode: ClimbMode; leaderMeters: number; climbers: readonly RoomClimber[]; onPick: (id: string) => void };

/** Every monkey at the height it is at now, on a cliff that grows with the leader. Places from left to right never change. */
export function CliffField({ mode, leaderMeters, climbers, onPick }: CliffFieldProps) {
  const { top, ticks } = cliffScale(leaderMeters);
  const groups = mode === "SOLO" ? [] : rankGroups(mode, climbers).sort((a, b) => a.no - b.no).map((group) => ({ ...group, members: [...group.members].sort(byName) }));
  const starts = groups.map((_, index) => groups.slice(0, index).reduce((sum, { members }) => sum + members.length, 0));
  const places = mode === "SOLO" ? [...climbers].sort(byName) : groups.flatMap(({ members }) => members);
  const left = (place: number) => `${((place + 0.5) / Math.max(1, places.length)) * 100}%`;
  const up = (meters: number) => `${(Math.min(meters, top) / top) * 100}%`;
  const size = places.length > 24 ? 40 : 52;

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <Box sx={{ position: "relative", flex: 1, minHeight: 0, mt: `${size}px`, ml: "52px" }}>
        {groups.map(({ no }, index) => (
          <Box key={no} aria-hidden sx={{ position: "absolute", top: 0, bottom: 0, left: `${(starts[index] / places.length) * 100}%`, width: `${(groups[index].members.length / places.length) * 100}%`, bgcolor: index % 2 ? "rgba(255,255,255,.08)" : "transparent" }} />
        ))}
        {[...ticks.filter((meters) => meters < top), top].map((meters) => (
          <Box key={meters} aria-hidden sx={{ position: "absolute", left: 0, right: 0, bottom: up(meters), borderTop: meters === top ? "3px solid" : "1px dashed", borderColor: meters === top ? "warning.main" : "rgba(255,255,255,.35)" }}>
            <Typography variant="caption" component="span" sx={{ position: "absolute", right: "100%", pr: 1, transform: "translateY(-50%)", whiteSpace: "nowrap" }}>{meters === top ? `Đỉnh ${top} m` : `${meters} m`}</Typography>
          </Box>
        ))}
        {places.map((climber, place) => (
          <ButtonBase
            key={climber.id}
            aria-label={`${climber.name}, ${climber.height} mét`}
            title={`${climber.name} · ${climber.height} m`}
            onClick={() => onPick(climber.id)}
            sx={{ position: "absolute", left: left(place), bottom: up(climber.height), transform: `translate(-50%, ${size * 0.5}px)`, transition: "bottom .5s linear", filter: climber.status === "offline" ? "grayscale(1) opacity(.55)" : undefined, "&:hover, &.Mui-focusVisible": { zIndex: 2, outline: "2px solid", outlineColor: "warning.main", borderRadius: "50%" }, "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}
          >
            <Monkey size={size} red={mode !== "SOLO" && climber.group % 2 === 0} />
          </ButtonBase>
        ))}
      </Box>
      <Box sx={{ position: "relative", flex: "none", height: mode === "SOLO" ? NAME_ROWS * 18 : 40, ml: "52px", mt: `${size * 0.6}px` }}>
        {mode === "SOLO"
          ? places.map(({ id, name }, place) => <Typography key={id} variant="caption" component="span" noWrap sx={{ position: "absolute", left: left(place), top: (place % NAME_ROWS) * 18, transform: "translateX(-50%)" }}>{name}</Typography>)
          : groups.map(({ no, score, members }, index) => (
              <Box key={no} sx={{ position: "absolute", left: left(starts[index] + (members.length - 1) / 2), transform: "translateX(-50%)", textAlign: "center", whiteSpace: "nowrap" }}>
                <Typography variant="caption" component="p" sx={{ color: groupColor(no) }}>{groups.length > 9 ? no : `${MODES[mode].group} ${no}`}</Typography>
                <Typography variant="subtitle2" component="p">{score} m</Typography>
              </Box>
            ))}
      </Box>
    </Box>
  );
}
