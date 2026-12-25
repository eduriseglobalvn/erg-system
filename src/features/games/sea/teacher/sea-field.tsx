// The big picture of a running match: every group side by side, with the ships each player still has and their points.
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { FLEET_SHIPS } from "@/features/games/sea/engine/sea-view";
import { rankGroups, type RoomClimber } from "@/features/games/teacher/host/host-room";
import { glassLine, glassRowSx, groupColor } from "@/features/games/teacher/host/host-styles";

/** Groups stay where they are from the start to the end, so a teacher finds a student where they were a minute ago. */
export function SeaField({ word, players, onPick }: { /** What a group is called. */ word: string; players: readonly RoomClimber[]; onPick: (id: string) => void }) {
  const groups = rankGroups("TEAM", players).sort((a, b) => a.no - b.no);
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "grid", alignContent: "start", gap: 1.25, gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))" }}>
      {groups.map(({ no, members }) => (
        <Box component="section" key={no} aria-label={`${word} ${no}`} sx={{ border: glassLine, borderLeft: `6px solid ${groupColor(no)}`, borderRadius: "12px", bgcolor: "rgba(255,255,255,.06)", p: 1 }}>
          <Typography variant="caption" component="h3" sx={{ color: groupColor(no) }}>{word} {no} · {members.length} bạn</Typography>
          {[...members].sort((a, b) => a.name.localeCompare(b.name, "vi")).map((player) => (
            <ButtonBase key={player.id} aria-label={`${player.name}: ${player.best} điểm, còn ${player.hearts} tàu`} onClick={() => onPick(player.id)} sx={{ ...glassRowSx, opacity: player.status === "offline" ? 0.45 : 1 }}>
              <Typography variant="body1" component="span" noWrap sx={{ flex: 1 }}>{player.name}{player.status === "offline" ? " · vắng" : ""}</Typography>
              <Box aria-hidden sx={{ display: "flex" }}>
                {Array.from({ length: FLEET_SHIPS }, (_, index) => <DirectionsBoatIcon key={index} fontSize="small" sx={{ opacity: index < player.hearts ? 1 : 0.22 }} />)}
              </Box>
              <Typography variant="subtitle1" component="span" sx={{ minWidth: "3.2em", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{player.best}</Typography>
            </ButtonBase>
          ))}
        </Box>
      ))}
    </Box>
  );
}
