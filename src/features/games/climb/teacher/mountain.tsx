import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import type { MapId } from "@/features/games/climb/engine/climb-level";
import { artUrl } from "@/features/games/climb/engine/climb-skins";
import { MODES, rankGroups, type ClimbMode, type RoomClimber } from "@/features/games/climb/teacher/climb-room";
import { groupColor } from "@/features/games/climb/teacher/host-styles";
import { Knight } from "@/features/games/climb/teacher/host-ui";
import { STAGE_METERS } from "@/features/games/climb/ui/map-names";

/** Names under the mountain are staggered over this many rows, so a whole class fits. */
const NAME_ROWS = 3;

const byName = (a: RoomClimber, b: RoomClimber) => a.name.localeCompare(b.name, "vi");

type MountainProps = { mode: ClimbMode; map: MapId; climbers: readonly RoomClimber[]; onPick: (id: string) => void };

/** Everybody at the height they are at now. Places from left to right never change, so a student is easy to follow. */
export function Mountain({ mode, map, climbers, onPick }: MountainProps) {
  const stages = Math.max(1, Math.ceil((Math.max(0, ...climbers.map(({ height }) => height)) + 1) / STAGE_METERS));
  const top = stages * STAGE_METERS;
  const step = stages > 2 ? STAGE_METERS / 2 : STAGE_METERS / 4;
  const lines = Array.from({ length: top / step + 1 }, (_, index) => index * step);

  const groups = mode === "SOLO" ? [] : rankGroups(mode, climbers).sort((a, b) => a.no - b.no).map((group) => ({ ...group, members: [...group.members].sort(byName) }));
  const starts = groups.map((_, index) => groups.slice(0, index).reduce((sum, { members }) => sum + members.length, 0));
  const places = mode === "SOLO" ? [...climbers].sort(byName) : groups.flatMap(({ members }) => members);
  const left = (place: number) => `${((place + 0.5) / Math.max(1, places.length)) * 100}%`;
  const up = (meters: number) => `${(meters / top) * 100}%`;
  const down = (meters: number) => `${100 - (meters / top) * 100}%`;
  const size = places.length > 24 ? 46 : 60;

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <Box sx={{ position: "relative", flex: 1, minHeight: 0, mt: `${size}px`, ml: "52px" }}>
        {groups.map(({ no }, index) => (
          <Box key={no} aria-hidden sx={{ position: "absolute", top: 0, bottom: 0, left: `${(starts[index] / places.length) * 100}%`, width: `${(groups[index].members.length / places.length) * 100}%`, bgcolor: index % 2 ? "rgba(255,255,255,.08)" : "transparent" }} />
        ))}
        {lines.map((meters) => {
          const summit = meters > 0 && meters % STAGE_METERS === 0;
          return (
            <Box key={meters} aria-hidden sx={{ position: "absolute", left: 0, right: 0, bottom: up(meters), borderTop: summit ? "3px solid" : "1px dashed", borderColor: summit ? "warning.main" : "rgba(255,255,255,.35)" }}>
              <Typography variant="caption" component="span" sx={{ position: "absolute", right: "100%", pr: 1, transform: "translateY(-50%)", whiteSpace: "nowrap" }}>{meters} m</Typography>
              {summit && <Typography variant="caption" component="span" sx={{ position: "absolute", right: 0, bottom: 2 }}>Đỉnh màn {meters / STAGE_METERS}</Typography>}
            </Box>
          );
        })}
        {mode === "ROPE" && (
          <Box component="svg" aria-hidden sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
            {groups.flatMap(({ no, members }, index) =>
              members.slice(1).map((climber, offset) => (
                <line key={climber.id} x1={left(starts[index] + offset)} y1={down(members[offset].height)} x2={left(starts[index] + offset + 1)} y2={down(climber.height)} stroke={groupColor(no)} strokeWidth={4} transform={`translate(0 ${-size * 0.35})`} />
              )),
            )}
          </Box>
        )}
        {places.map((climber, place) => (
          <ButtonBase
            key={climber.id}
            aria-label={`${climber.name}, ${climber.height} mét`}
            title={`${climber.name} · ${climber.height} m`}
            onClick={() => onPick(climber.id)}
            sx={{ position: "absolute", left: left(place), bottom: up(climber.height), transform: `translate(-50%, ${size * 0.3}px)`, flexDirection: "column", transition: "bottom .5s linear", filter: climber.status === "offline" ? "grayscale(1) opacity(.55)" : undefined, "&:hover, &.Mui-focusVisible": { zIndex: 2, outline: "2px solid", outlineColor: "warning.main", borderRadius: "8px" }, "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}
          >
            <Knight size={size} red={mode !== "SOLO" && climber.group % 2 === 0} pose={climber.status === "hanging" ? "hang" : climber.status === "climbing" ? "run" : "idle"} />
            <Box component="img" src={artUrl(map, "ledge-small")} alt="" sx={{ display: "block", width: size * 0.7, mt: `${-size * 0.14}px` }} />
          </ButtonBase>
        ))}
      </Box>
      <Box sx={{ position: "relative", flex: "none", height: mode === "SOLO" ? NAME_ROWS * 18 : 40, ml: "52px", mt: `${size * 0.45}px` }}>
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
