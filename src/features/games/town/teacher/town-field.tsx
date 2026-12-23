// The big picture of a running match: one money column per player, grouped by table.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { rankGroups, type ClimbMode, type RoomClimber } from "@/features/games/teacher/host/host-room";
import { groupColor } from "@/features/games/teacher/host/host-styles";
import { SEAT_COLORS } from "@/features/games/town/engine/town-board";
import { chartTop } from "@/features/games/town/teacher/read-town-room";

/** Names under the columns are staggered over this many rows, so a whole class fits. */
const NAME_ROWS = 3;
const byName = (a: RoomClimber, b: RoomClimber) => a.name.localeCompare(b.name, "vi");

type TownFieldProps = { mode: ClimbMode; players: readonly RoomClimber[]; onPick: (id: string) => void };

/** Places from left to right never change, so a teacher finds a student where they were a minute ago. */
export function TownField({ mode, players, onPick }: TownFieldProps) {
  const places = mode === "SOLO" ? [...players].sort(byName) : rankGroups(mode, players).sort((a, b) => a.no - b.no).flatMap(({ members }) => [...members].sort(byName));
  const top = chartTop(Math.max(0, ...players.map(({ height }) => height)));
  const ticks = [0.25, 0.5, 0.75, 1].map((share) => Math.round(top * share));

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <Box sx={{ position: "relative", flex: 1, minHeight: 0, mt: 3, ml: "64px", mb: `${NAME_ROWS * 18 + 4}px`, display: "flex", alignItems: "flex-end", gap: "3px" }}>
        {ticks.map((value) => (
          <Box key={value} aria-hidden sx={{ position: "absolute", left: 0, right: 0, bottom: `${(value / top) * 100}%`, borderTop: "1px dashed rgba(255,255,255,.35)" }}>
            <Typography variant="caption" component="span" sx={{ position: "absolute", right: "100%", pr: 1, transform: "translateY(-50%)", whiteSpace: "nowrap" }}>{value} xu</Typography>
          </Box>
        ))}
        {places.map((player, place) => (
          <ButtonBase
            key={player.id}
            aria-label={`${player.name}, ${player.height} xu`}
            title={`${player.name} · ${player.height} xu · ${player.hearts} ô đất`}
            onClick={() => onPick(player.id)}
            sx={{ position: "relative", flex: 1, minWidth: 0, maxWidth: 72, height: `${Math.max(1.5, (Math.min(player.height, top) / top) * 100)}%`, borderRadius: "6px 6px 0 0", bgcolor: mode === "SOLO" ? SEAT_COLORS[2] : groupColor(player.group), opacity: player.status === "offline" ? 0.4 : 1, transition: "height .5s ease-out", "&:hover, &.Mui-focusVisible": { outline: "2px solid white" }, "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}
          >
            {places.length <= 24 && <Typography variant="caption" component="span" sx={{ position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap" }}>{player.height}</Typography>}
            <Typography variant="caption" component="span" noWrap sx={{ position: "absolute", top: `calc(100% + ${4 + (place % NAME_ROWS) * 18}px)`, left: "50%", transform: "translateX(-50%)", maxWidth: 120, color: mode === "SOLO" ? undefined : groupColor(player.group) }}>{player.name}</Typography>
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}
