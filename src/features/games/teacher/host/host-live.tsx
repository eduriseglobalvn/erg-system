import AddIcon from "@mui/icons-material/Add";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { MODES, type HostRoom } from "@/features/games/teacher/host/host-room";
import { ClimberTable, Concerns, Leaders, MissedQuestions } from "@/features/games/teacher/host/host-live-panels";
import { alertColor, bigText, glassButtonSx, glassIconSx, glassToggleSx } from "@/features/games/teacher/host/host-styles";
import { GlassPanel, HostStage, type HostGame } from "@/features/games/teacher/host/host-ui";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { useNow } from "@/features/games/use-now";

const MINUTE = 60_000;
/** The clock turns yellow for the last seconds. */
const HURRY = 30_000;

type HostLiveProps = {
  game: HostGame;
  /** The game's big picture of where everybody is. */
  field: ReactNode;
  room: HostRoom;
  getRemainingMs: () => number;
  /** Until the start while COUNTDOWN. */
  getCountdownMs: () => number;
  onAddMinutes: (minutes: 1 | -1) => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onPick: (climberId: string) => void;
};

function TimeControl({ getRemainingMs, paused, onAddMinutes }: Pick<HostLiveProps, "getRemainingMs" | "onAddMinutes"> & { paused: boolean }) {
  useNow(250);
  const left = getRemainingMs();
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
      <ErgIconButton label="Bớt 1 phút" disabled={left <= MINUTE} onClick={() => onAddMinutes(-1)} sx={glassIconSx}><RemoveIcon /></ErgIconButton>
      <Typography role="timer" aria-label="Thời gian còn lại" variant="h1" component="p" sx={{ fontSize: bigText.number, minWidth: "3em", textAlign: "center", fontVariantNumeric: "tabular-nums", color: paused || left < HURRY ? alertColor : undefined }}>{formatClock(left)}</Typography>
      <ErgIconButton label="Thêm 1 phút" onClick={() => onAddMinutes(1)} sx={glassIconSx}><AddIcon /></ErgIconButton>
    </Box>
  );
}

function Countdown({ getCountdownMs }: Pick<HostLiveProps, "getCountdownMs">) {
  useNow(200);
  return <Typography role="status" component="p" variant="h1" sx={{ fontSize: bigText.countdown, lineHeight: 1 }}>{Math.max(1, Math.ceil(getCountdownMs() / 1000))}</Typography>;
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <Box sx={{ textAlign: "center" }}>
      <Typography variant="h2" component="p">{value}</Typography>
      <Typography variant="caption" component="p">{label}</Typography>
    </Box>
  );
}

/** While the match runs: where everybody is, who needs help and which questions the class misses. */
export function HostLive({ game, field, room, getRemainingMs, getCountdownMs, onAddMinutes, onPause, onResume, onEnd, onPick }: HostLiveProps) {
  const [view, setView] = useState<"mountain" | "list">("mountain");
  const { climbers, phase } = room;
  const paused = phase === "PAUSED";
  const answered = climbers.reduce((sum, climber) => sum + climber.answered, 0);
  const correct = climbers.reduce((sum, climber) => sum + climber.correct, 0);
  const online = climbers.filter(({ status }) => status !== "offline").length;

  return (
    <HostStage backdrop={game.backdrop} label={`Theo dõi ${game.name}`}>
      <Box sx={{ ...gamePanelSx, position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 2, px: 2, py: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h3" component="h1" noWrap>{game.name} · {room.className} · mã {room.code}</Typography>
          <Typography variant="body2" noWrap>{MODES[room.mode].name} · {room.quizTitle}</Typography>
        </Box>
        <TimeControl getRemainingMs={getRemainingMs} paused={paused} onAddMinutes={onAddMinutes} />
        <ErgButton variant="outlined" disabled={phase === "COUNTDOWN"} leadingIcon={paused ? <PlayArrowIcon /> : <PauseIcon />} onClick={paused ? onResume : onPause} sx={glassButtonSx}>{paused ? "Chơi tiếp" : "Tạm dừng"}</ErgButton>
        <ErgButton variant="outlined" onClick={onEnd} sx={glassButtonSx}>Kết thúc sớm</ErgButton>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "1fr minmax(280px, 25%)", gap: 2 }}>
        <GlassPanel sx={{ minHeight: 0, ...(view === "mountain" && { background: "linear-gradient(rgba(22,36,74,.5), rgba(22,36,74,.85))" }) }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
            <ToggleButtonGroup exclusive size="small" aria-label="Cách xem" value={view} onChange={(_, next: typeof view | null) => next && setView(next)} sx={{ mr: "auto" }}>
              <ToggleButton value="mountain" sx={glassToggleSx}>{game.fieldName}</ToggleButton>
              <ToggleButton value="list" sx={glassToggleSx}>Danh sách</ToggleButton>
            </ToggleButtonGroup>
            <Figure value={`${online}/${climbers.length}`} label="đang kết nối" />
            <Figure value={answered ? `${Math.round((correct / answered) * 100)}%` : "–"} label="trả lời đúng" />
            <Figure value={String(answered)} label="lượt trả lời" />
          </Box>
          {view === "mountain" ? field : <ClimberTable room={room} onPick={onPick} />}
        </GlassPanel>

        <Box sx={{ minHeight: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <Leaders room={room} onPick={onPick} />
          <Concerns room={room} onPick={onPick} />
          <MissedQuestions room={room} />
        </Box>
      </Box>

      {(phase === "COUNTDOWN" || paused) && (
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", textAlign: "center", bgcolor: "rgba(12,20,44,.6)" }}>
          {paused ? (
            <>
              <Typography role="status" component="p" variant="h1" sx={{ fontSize: bigText.number }}>Đang tạm dừng</Typography>
              <Typography variant="body1">Màn hình học sinh cũng dừng, đồng hồ không chạy.</Typography>
            </>
          ) : <Countdown getCountdownMs={getCountdownMs} />}
        </Box>
      )}
    </HostStage>
  );
}
