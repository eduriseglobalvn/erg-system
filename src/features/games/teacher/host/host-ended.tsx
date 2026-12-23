import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { groupWord, hostCopy, rankClimbers, rankGroups, type HostRoom } from "@/features/games/teacher/host/host-room";
import { alertColor, bigText, glassButtonSx, glassLine } from "@/features/games/teacher/host/host-styles";
import { BigTitle, GlassPanel, GroupDot, HostStage, type HostGame } from "@/features/games/teacher/host/host-ui";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";

const TOP = 5;
const GROUPS = 3;
const REVIEW = 3;
const MEDALS = ["hsl(45, 100%, 58%)", "hsl(214, 26%, 80%)", "hsl(24, 72%, 62%)"];

/** Each row is a little shorter than the one above: steps going down from the winner. */
const stepSx = (index: number) => ({
  ...gamePanelSx,
  flex: 1,
  minHeight: 0,
  maxHeight: 130,
  width: `${100 - index * 6}%`,
  display: "flex",
  alignItems: "center",
  gap: 2,
  px: 2,
  ...(MEDALS[index] && { borderColor: MEDALS[index] }),
  animation: "climb-step .45s ease-out both",
  animationDelay: `${index * 0.35}s`,
  "@keyframes climb-step": { from: { opacity: 0, transform: "translateX(-60px)" } },
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
});

type HostEndedProps = {
  game: HostGame;
  room: HostRoom;
  /** Out of time, not stopped by the teacher. */
  timeUp: boolean;
  onAgain: () => void;
  onExit: () => void;
};

/** The match is over: the five best from first to fifth, then the groups, the rest of the class and what to teach again. */
export function HostEnded({ game, room, timeUp, onAgain, onExit }: HostEndedProps) {
  if (room.phase === "CANCELLED") {
    return (
      <HostStage backdrop={game.backdrop} label="Phòng đã hủy">
        <GlassPanel sx={{ m: "auto", alignItems: "center", px: 6, py: 4 }}>
          <BigTitle>Phòng đã hủy</BigTitle>
          <Typography variant="body1">Trò chơi chưa bắt đầu nên không có kết quả.</Typography>
          <ErgButton onClick={onExit}>Về trang trò chơi</ErgButton>
        </GlassPanel>
      </HostStage>
    );
  }
  const { mode, climbers, worst } = room;
  const ranked = rankClimbers(climbers);
  const groups = mode === "SOLO" ? [] : rankGroups(mode, climbers).slice(0, GROUPS);
  const word = groupWord(room);
  const { unit, top } = hostCopy(room);

  return (
    <HostStage backdrop={game.backdrop} label={`Kết quả ${game.name}`}>
      <Box sx={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 3 }}>
        <Box sx={{ minHeight: 0, display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Box sx={{ ...gamePanelSx, alignSelf: "flex-start", px: 3, py: 1 }}>
            <BigTitle>{timeUp ? "Hết giờ!" : "Kết thúc!"} Top {Math.min(TOP, ranked.length)} {top}</BigTitle>
          </Box>
          <Box component="ol" sx={{ m: 0, p: 0, flex: 1, minHeight: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 1.25 }}>
            {ranked.slice(0, TOP).map((climber, index) => (
              <Box component="li" key={climber.id} sx={stepSx(index)}>
                <Typography component="span" variant="h1" sx={{ fontSize: bigText.number, width: "1.4em", height: "1.4em", display: "grid", placeItems: "center", flex: "none", borderRadius: "50%", bgcolor: MEDALS[index] ?? "rgba(255,255,255,.18)", color: MEDALS[index] ? "rgb(22,36,74)" : "inherit" }}>{index + 1}</Typography>
                <game.Avatar size={84} pose={index === 0 ? "jump" : "idle"} red={mode !== "SOLO" && climber.group % 2 === 0} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography component="p" variant="h1" noWrap sx={{ fontSize: bigText.title }}>{climber.name}</Typography>
                  <Typography variant="body1" component="p">Đúng {climber.correct}/{climber.answered} câu{word && ` · ${word} ${climber.group}`}</Typography>
                </Box>
                <Typography component="p" variant="h1" sx={{ fontSize: bigText.number, whiteSpace: "nowrap" }}>{climber.best} {unit}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

        <GlassPanel sx={{ minHeight: 0 }}>
          {groups.length > 0 && (
            <Box>
              <Typography variant="h4" component="h2">{word} dẫn đầu</Typography>
              {groups.map(({ no, score, members }, index) => (
                <Box key={no} sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.5 }}>
                  <Typography variant="subtitle1" component="span">{index + 1}</Typography>
                  <GroupDot no={no} />
                  <Typography variant="body1" component="span" noWrap sx={{ flex: 1 }}>{word} {no}: {members.map(({ name }) => name).join(", ")}</Typography>
                  <Typography variant="subtitle1" component="span">{score} {unit}</Typography>
                </Box>
              ))}
            </Box>
          )}
          {ranked.length > TOP && <Typography variant="h4" component="h2">Các bạn còn lại</Typography>}
          <Box component="ol" start={TOP + 1} sx={{ m: 0, p: 0, listStyle: "none", flex: 1, minHeight: 80, overflowY: "auto" }}>
            {ranked.slice(TOP).map((climber, index) => (
              <Box component="li" key={climber.id} sx={{ display: "flex", gap: 1.5, p: 0.5, borderTop: index ? glassLine : 0 }}>
                <Typography variant="body1" component="span" sx={{ width: 24 }}>{index + TOP + 1}</Typography>
                <Typography variant="body1" component="span" noWrap sx={{ flex: 1 }}>{climber.name}</Typography>
                <Typography variant="body1" component="span" sx={{ opacity: 0.8 }}>{climber.correct}/{climber.answered} câu</Typography>
                <Typography variant="subtitle1" component="span" sx={{ width: 60, textAlign: "right" }}>{climber.best} {unit}</Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ borderTop: glassLine, pt: 1.25 }}>
            <Typography variant="h4" component="h2">Cần giảng lại</Typography>
            {worst.length === 0 && <Typography variant="body2">Không có câu nào bị sai.</Typography>}
            {worst.slice(0, REVIEW).map(({ id, title, players }) => (
              <Typography key={id} variant="body2" sx={{ mt: 0.5 }}><Box component="strong" sx={{ color: alertColor }}>{players} bạn sai</Box> · {title}</Typography>
            ))}
          </Box>
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <ErgButton variant="outlined" size="large" onClick={onAgain} sx={{ ...glassButtonSx, flex: 1 }}>Chơi lại</ErgButton>
            <ErgButton size="large" onClick={onExit} sx={{ flex: 1.3 }}>Về trang trò chơi</ErgButton>
          </Box>
        </GlassPanel>
      </Box>
    </HostStage>
  );
}
