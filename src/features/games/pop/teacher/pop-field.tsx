// The big picture of a running match: one card per table, its players best first.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { rankGroups, type RoomClimber } from "@/features/games/teacher/host/host-room";
import { glassLine, glassRowSx, groupColor } from "@/features/games/teacher/host/host-styles";

/** Tables keep their place on the screen, so a teacher finds a student where they were a minute ago. */
export function PopField({ players, onPick }: { players: readonly RoomClimber[]; onPick: (id: string) => void }) {
  const tables = rankGroups("TEAM", players).sort((a, b) => a.no - b.no);
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", alignContent: "start", gap: 1.5, pt: 1 }}>
      {tables.map(({ no, members }) => (
        <Box key={no} component="section" aria-label={`Bàn ${no}`} sx={{ border: glassLine, borderRadius: "12px", p: 1, bgcolor: "rgba(255,255,255,.06)" }}>
          <Typography variant="subtitle2" component="h3" sx={{ color: groupColor(no), px: 1 }}>Bàn {no}</Typography>
          {members.map((player) => (
            <ButtonBase key={player.id} onClick={() => onPick(player.id)} aria-label={`${player.name}, ${player.best} điểm`} sx={{ ...glassRowSx, opacity: player.status === "offline" ? 0.45 : 1 }}>
              <Typography variant="body2" component="span" noWrap sx={{ flex: 1, minWidth: 0 }}>{player.name}</Typography>
              {player.status === "asked" && <Typography variant="caption" component="span">đang trả lời</Typography>}
              <Typography variant="subtitle2" component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>{player.best}</Typography>
            </ButtonBase>
          ))}
        </Box>
      ))}
    </Box>
  );
}
