// What stands around the mountain while the match runs: leaders, students who need help, missed questions and the full list.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { concern, groupWord, hostCopy, rankClimbers, rankGroups, statusName, type HostRoom } from "@/features/games/teacher/host/host-room";
import { alertColor, glassLine, glassRowSx } from "@/features/games/teacher/host/host-styles";
import { GlassPanel, GroupDot } from "@/features/games/teacher/host/host-ui";

const LEADERS = 5;
const CONCERNS = 4;
const WORST = 3;

type PanelProps = { room: HostRoom; onPick: (climberId: string) => void };

export function Leaders({ room, onPick }: PanelProps) {
  const { mode, climbers } = room;
  const { unit } = hostCopy(room);
  return (
    <GlassPanel title="Dẫn đầu" sx={{ gap: 0.25 }}>
      {mode === "SOLO"
        ? rankClimbers(climbers).slice(0, LEADERS).map(({ id, name, best }, index) => (
            <ButtonBase key={id} onClick={() => onPick(id)} sx={glassRowSx}>
              <Typography variant="subtitle1" component="span" sx={{ width: 20 }}>{index + 1}</Typography>
              <Typography variant="subtitle1" component="span" noWrap sx={{ flex: 1 }}>{name}</Typography>
              <Typography variant="subtitle1" component="span">{best} {unit}</Typography>
            </ButtonBase>
          ))
        : rankGroups(mode, climbers).slice(0, LEADERS).map(({ no, score, members }, index) => (
            <Box key={no} sx={glassRowSx}>
              <Typography variant="subtitle1" component="span" sx={{ width: 20 }}>{index + 1}</Typography>
              <GroupDot no={no} />
              <Typography variant="subtitle1" component="span" noWrap sx={{ flex: 1 }}>
                {groupWord(room)} {no} <Typography variant="caption" component="span">{members.map(({ name }) => name).join(", ")}</Typography>
              </Typography>
              <Typography variant="subtitle1" component="span">{score} {unit}</Typography>
            </Box>
          ))}
    </GlassPanel>
  );
}

export function Concerns({ room, onPick }: PanelProps) {
  const found = room.climbers.flatMap((climber) => {
    const reason = concern(climber);
    return reason ? [{ climber, reason }] : [];
  });
  return (
    <GlassPanel title={found.length ? `Cần chú ý (${found.length})` : "Cần chú ý"} sx={{ gap: 0.25 }}>
      {found.length === 0 && <Typography variant="body2">Cả lớp đang chơi bình thường.</Typography>}
      {found.slice(0, CONCERNS).map(({ climber, reason }) => (
        <ButtonBase key={climber.id} onClick={() => onPick(climber.id)} sx={glassRowSx}>
          <Typography variant="subtitle1" component="span" noWrap sx={{ flex: 1 }}>{climber.name}</Typography>
          <Typography variant="caption" component="span" sx={{ color: alertColor, whiteSpace: "nowrap" }}>{reason}</Typography>
        </ButtonBase>
      ))}
    </GlassPanel>
  );
}

export function MissedQuestions({ room }: Pick<PanelProps, "room">) {
  return (
    <GlassPanel title="Câu sai nhiều nhất" sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
      {room.worst.length === 0 && <Typography variant="body2">Chưa có câu nào bị sai.</Typography>}
      {room.worst.slice(0, WORST).map(({ id, title, players }) => (
        <Box key={id}>
          <Typography variant="body2">{title}</Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.25 }}>
            <Box aria-hidden sx={{ flex: 1, height: 8, borderRadius: "4px", bgcolor: "rgba(255,255,255,.2)", overflow: "hidden" }}>
              <Box sx={{ width: `${(players / Math.max(1, room.climbers.length)) * 100}%`, height: "100%", bgcolor: "error.main" }} />
            </Box>
            <Typography variant="caption">{players} bạn sai</Typography>
          </Box>
        </Box>
      ))}
    </GlassPanel>
  );
}

const tableSx = {
  width: "100%",
  borderCollapse: "collapse",
  typography: "body1",
  "& th": { position: "sticky", top: 0, textAlign: "left", typography: "caption", bgcolor: "rgb(33,50,94)", p: 1 },
  "& td": { px: 1, py: 0.75, borderTop: glassLine },
  "& tbody tr:hover": { bgcolor: "rgba(255,255,255,.12)" },
} as const;

export function ClimberTable({ room, onPick }: PanelProps) {
  const word = groupWord(room);
  const { unit, now, best, lives } = hostCopy(room);
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
      <Box component="table" sx={tableSx}>
        <thead>
          <tr>{["Hạng", "Tên", ...(word ? [word] : []), now, best, lives.label, "Câu đúng", "Trạng thái"].map((head) => <th key={head} scope="col">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rankClimbers(room.climbers).map((climber, index) => {
            const reason = concern(climber);
            return (
              <tr key={climber.id}>
                <td>{index + 1}</td>
                <td><ButtonBase onClick={() => onPick(climber.id)} sx={{ typography: "subtitle1", textDecoration: "underline", textUnderlineOffset: "3px" }}>{climber.name}</ButtonBase></td>
                {word && <td>{climber.group}</td>}
                <td>{climber.height} {unit}</td>
                <td>{climber.best} {unit}</td>
                <td>{climber.hearts}{lives.of ? `/${lives.of}` : ""}</td>
                <td>{climber.correct}/{climber.answered}</td>
                <Box component="td" sx={{ color: reason ? alertColor : undefined }}>{reason ?? statusName(climber.status, room.copy)}</Box>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
