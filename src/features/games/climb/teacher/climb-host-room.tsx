import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ClimbNotice } from "@/features/games/climb/student/climb-screens";
import { ClimbHostView } from "@/features/games/climb/teacher/climb-host-view";
import { readClimbRoom } from "@/features/games/climb/teacher/read-room";
import type { ClientMessage, RoomSummary } from "@/features/games/game-types";
import { remainingMs } from "@/features/games/room-state";
import { newGameHref } from "@/features/games/teacher/game-catalog";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

/** The teacher's control room of the climbing game: socket state in, commands out. */
export default function ClimbHostRoom({ roomId, room: summary }: { roomId: string; room: RoomSummary }) {
  const { state, send, retryNow } = useGameSocket(roomId);
  const [stopped, setStopped] = useState(false);
  const navigate = useNavigate();
  const exit = () => void navigate({ href: teacherPath("/games") });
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
  const room = readClimbRoom(state, summary);
  const over = phase === "ENDED" || phase === "CANCELLED";
  if (phase === null) {
    return connection === "failed"
      ? <ClimbNotice map={room.map} title="Không vào được phòng" text="Phòng đã đóng, hoặc đang mở ở máy khác." action={{ label: "Thử lại", onClick: retryNow }} />
      : <ClimbNotice map={room.map} title="Leo núi" text="Đang kết nối phòng…" />;
  }
  return (
    <>
      <ClimbHostView
        room={room}
        joinUrl={`${window.location.origin}${studentPath(`/games/${encodeURIComponent(roomId)}`)}`}
        timeUp={!stopped}
        getRemainingMs={() => remainingMs(state, Date.now())}
        getCountdownMs={() => (state.countdownStartsAt ?? 0) - (Date.now() + state.clockOffsetMs)}
        onSettings={({ mode, teamSize, minutes, map, level }) => command({ type: "host.settings", data: { mode, groupSize: mode === "TEAM" ? teamSize : 0, minutes, options: { ...(map && { map }), ...(level && { level }) } } })}
        onShuffle={() => command({ type: "host.shuffle", data: {} })}
        onMove={(playerId, team) => command({ type: "host.move", data: { playerId, team } })}
        onStart={() => command({ type: "host.start", data: {} })}
        onAddMinutes={(minutes) => command({ type: "host.time", data: { minutes } })}
        onPause={() => command({ type: "host.pause", data: {} })}
        onResume={() => command({ type: "host.resume", data: {} })}
        onEnd={() => {
          if (!command({ type: "host.end", data: {} })) return;
          if (phase === "LOBBY") pickAgain();
          else setStopped(true);
        }}
        onAgain={pickAgain}
        onExit={exit}
      />
      {connection !== "open" && !over && <ClimbNotice title="Mất kết nối" text="Đang nối lại. Các bạn vẫn chơi bình thường." action={{ label: "Thử lại ngay", onClick: retryNow }} />}
    </>
  );
}
