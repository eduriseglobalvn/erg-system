import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { concern, MODES, STATUS_NAMES, type ClimbMode, type RoomClimber } from "@/features/games/teacher/host/host-room";
import type { HostGame } from "@/features/games/teacher/host/host-ui";

/** One student up close: progress, and the questions to go over again. */
export function ClimberDialog({ Avatar, climber, rank, mode, onClose }: { Avatar: HostGame["Avatar"]; climber: RoomClimber; rank: number; mode: ClimbMode; onClose: () => void }) {
  const facts = [
    ["Hạng", String(rank)],
    ["Đang ở", `${climber.height} m`],
    ["Cao nhất", `${climber.best} m`],
    ["Tim", `${climber.hearts}/3`],
    ["Câu đúng", `${climber.correct}/${climber.answered}`],
  ];
  const place = mode === "SOLO" ? "" : `${MODES[mode].group} ${climber.group} · `;
  return (
    <ErgDialog open title={climber.name} description={`${place}${concern(climber) ?? STATUS_NAMES[climber.status]}`} onClose={onClose} actions={<ErgButton variant="outlined" onClick={onClose}>Đóng</ErgButton>}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Avatar size={96} red={mode !== "SOLO" && climber.group % 2 === 0} />
        <Box component="dl" sx={{ m: 0, flex: 1, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 1 }}>
          {facts.map(([label, value]) => (
            <Box key={label}>
              <Typography variant="caption" component="dt" sx={{ color: "text.secondary" }}>{label}</Typography>
              <Typography variant="h4" component="dd" sx={{ m: 0 }}>{value}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
      <Typography variant="subtitle1" component="h3" sx={{ mt: 2 }}>Câu đã làm sai</Typography>
      {climber.wrong.length === 0 ? <Typography variant="body2">Chưa sai câu nào.</Typography> : (
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {climber.wrong.map((title) => <Typography key={title} component="li" variant="body2">{title}</Typography>)}
        </Box>
      )}
    </ErgDialog>
  );
}
