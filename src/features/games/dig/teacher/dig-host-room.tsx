import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { readClimbRoom } from "@/features/games/climb/teacher/read-room";
import { DIG_HOST_COPY, DIG_HOST_GAME, DIG_NAME, DigAvatar, DigNotice } from "@/features/games/dig/ui/dig-look";
import type { ClientMessage, RoomSummary } from "@/features/games/game-types";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { newGameHref } from "@/features/games/teacher/game-catalog";
import { HostEnded } from "@/features/games/teacher/host/host-ended";
import { HostLive } from "@/features/games/teacher/host/host-live";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";
import { rankClimbers, type HostRoom, type RoomClimber } from "@/features/games/teacher/host/host-room";
import { glassIconSx, glassLine } from "@/features/games/teacher/host/host-styles";
import { ClimberDialog } from "@/features/games/teacher/host/player-dialog";
import { MinutesInput } from "@/features/games/teacher/minutes-input";
import { clampDuration, DURATION_MAX, DURATION_MIN } from "@/features/games/teacher/room-settings";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

/** The room as the server tells it: the same players as the climb, counted in points; everybody plays a board of their own. */
export function readDigRoom(state: RoomViewState, summary: RoomSummary | undefined): HostRoom {
  const { map: _map, ...room } = readClimbRoom(state, summary);
  return { ...room, mode: "SOLO", copy: DIG_HOST_COPY };
}

/** The big picture of a running match: one card per student, in an order that never changes. */
function DigField({ players, onPick }: { players: readonly RoomClimber[]; onPick: (id: string) => void }) {
  const places = [...players].sort((a, b) => a.name.localeCompare(b.name, "vi"));
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", alignContent: "start", gap: 1, pt: 1 }}>
      {places.map(({ id, name, best, hearts, status }) => (
        <ButtonBase key={id} aria-label={`${name}, bãi ${hearts}, ${best} điểm`} onClick={() => onPick(id)} sx={{ display: "flex", alignItems: "center", gap: 1, p: 1, borderRadius: "12px", border: glassLine, bgcolor: "rgba(255,255,255,.1)", textAlign: "left", opacity: status === "offline" ? 0.45 : 1, "&:hover, &.Mui-focusVisible": { outline: "2px solid white" } }}>
          <DigAvatar size={36} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" component="p" noWrap>{name}</Typography>
            <Typography variant="caption" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>Bãi {hearts} · {best} điểm{status === "asked" ? " · đang trả lời" : ""}</Typography>
          </Box>
        </ButtonBase>
      ))}
    </Box>
  );
}

function Minutes({ minutes, onChange }: { minutes: number; onChange: (next: number) => void }) {
  const set = (next: number) => onChange(clampDuration(next));
  return (
    <Box>
      <Typography variant="subtitle2" component="h2" sx={{ mb: 0.5 }}>Thời gian chơi</Typography>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <ErgIconButton label="Bớt 1 phút" disabled={minutes <= DURATION_MIN} onClick={() => set(minutes - 1)} sx={glassIconSx}><RemoveIcon /></ErgIconButton>
        <MinutesInput variant="h3" value={minutes} onChange={set} />
        <ErgIconButton label="Thêm 1 phút" disabled={minutes >= DURATION_MAX} onClick={() => set(minutes + 1)} sx={glassIconSx}><AddIcon /></ErgIconButton>
      </Box>
      <Typography variant="caption" component="p">Cả lớp đua qua cùng những bãi mìn, ai tới rương trước được thưởng nhiều hơn. Hết giờ, trò chơi dừng và hiện top 5 điểm cao nhất.</Typography>
    </Box>
  );
}

/** The teacher's control room of Vượt Bãi Mìn: socket state in, commands out. */
export default function DigHostRoom({ roomId, room: summary }: { roomId: string; room: RoomSummary }) {
  const { state, send, retryNow } = useGameSocket(roomId);
  const [stopped, setStopped] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const navigate = useNavigate();
  const pickAgain = () => void navigate({ href: newGameHref(summary) });

  useEffect(() => {
    if (state.error) toast.error(state.error.message);
  }, [state.error]);

  const command = (message: ClientMessage) => {
    const sent = send(message);
    if (!sent) toast.error("Mất kết nối, thử lại sau ít giây.");
    return sent;
  };

  const { phase, connection } = state;
  if (phase === null) {
    return connection === "failed"
      ? <DigNotice backdrop title="Không vào được phòng" text="Phòng đã đóng, hoặc đang mở ở máy khác." action={{ label: "Thử lại", onClick: retryNow }} />
      : <DigNotice backdrop title={DIG_NAME} text="Đang kết nối phòng…" />;
  }
  const room = readDigRoom(state, summary);
  const inLobby = phase === "LOBBY";
  const over = phase === "ENDED" || phase === "CANCELLED";
  const ranked = rankClimbers(room.climbers);
  const index = ranked.findIndex(({ id }) => id === picked);
  const end = () => {
    if (!command({ type: "host.end", data: {} })) return;
    if (inLobby) pickAgain();
    else setStopped(true);
  };

  return (
    <>
      {inLobby ? (
        <HostLobby game={DIG_HOST_GAME} room={room} joinUrl={`${window.location.origin}${studentPath(`/games/${encodeURIComponent(roomId)}`)}`} settings={<Minutes minutes={room.minutes} onChange={(minutes) => command({ type: "host.settings", data: { mode: "SOLO", groupSize: 0, minutes, options: {} } })} />} onShuffle={() => undefined} onMove={() => undefined} onStart={() => command({ type: "host.start", data: {} })} onCancel={() => setConfirming(true)} />
      ) : over ? (
        <HostEnded game={DIG_HOST_GAME} room={room} timeUp={!stopped} onAgain={pickAgain} onExit={() => void navigate({ href: teacherPath("/games") })} />
      ) : (
        <HostLive game={DIG_HOST_GAME} field={<DigField players={room.climbers} onPick={setPicked} />} room={room} getRemainingMs={() => remainingMs(state, Date.now())} getCountdownMs={() => (state.countdownStartsAt ?? 0) - (Date.now() + state.clockOffsetMs)} onAddMinutes={(minutes) => command({ type: "host.time", data: { minutes } })} onPause={() => command({ type: "host.pause", data: {} })} onResume={() => command({ type: "host.resume", data: {} })} onEnd={() => setConfirming(true)} onPick={setPicked} />
      )}
      {index >= 0 && !over && <ClimberDialog Avatar={DigAvatar} climber={ranked[index]} rank={index + 1} mode="SOLO" copy={room.copy} onClose={() => setPicked(null)} />}
      <ErgConfirmDialog
        open={confirming && !over}
        title={inLobby ? "Đổi bộ câu hỏi?" : "Kết thúc trò chơi sớm?"}
        description={inLobby ? "Phòng này bị hủy và các bạn đã vào sẽ ra ngoài. Sau đó bạn chọn lại bộ câu hỏi." : "Trò chơi dừng ngay và hiện top 5. Không hoàn tác được."}
        confirmLabel={inLobby ? "Hủy phòng" : "Kết thúc"}
        cancelLabel="Quay lại"
        destructive
        onConfirm={() => {
          setConfirming(false);
          end();
        }}
        onCancel={() => setConfirming(false)}
      />
      {connection !== "open" && !over && <DigNotice title="Mất kết nối" text="Đang nối lại. Các bạn vẫn chơi bình thường." action={{ label: "Thử lại ngay", onClick: retryNow }} />}
    </>
  );
}
