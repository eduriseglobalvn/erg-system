import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { ClientMessage, RoomSummary } from "@/features/games/game-types";
import { remainingMs } from "@/features/games/room-state";
import { SeaNotice } from "@/features/games/sea/student/sea-screens";
import { readLevels, readSeaRoom } from "@/features/games/sea/teacher/read-sea-room";
import { SeaHostView } from "@/features/games/sea/teacher/sea-host-view";
import { SEA_MODE, SEA_NAME } from "@/features/games/sea/ui/sea-copy";
import { newGameHref } from "@/features/games/teacher/game-catalog";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

/** The teacher's control room of Hải Chiến Tri Thức: socket state in, commands out. */
export default function SeaHostRoom({ roomId, room: summary }: { roomId: string; room: RoomSummary }) {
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
  const room = readSeaRoom(state, summary);
  const over = phase === "ENDED" || phase === "CANCELLED";
  if (phase === null) {
    return connection === "failed"
      ? <SeaNotice backdrop title="Không vào được phòng" text="Phòng đã đóng, hoặc đang mở ở máy khác." action={{ label: "Thử lại", onClick: retryNow }} />
      : <SeaNotice backdrop title={SEA_NAME} text="Đang kết nối phòng…" />;
  }
  return (
    <>
      <SeaHostView
        room={room}
        levels={readLevels(state)}
        joinUrl={`${window.location.origin}${studentPath(`/games/${encodeURIComponent(roomId)}`)}`}
        timeUp={!stopped}
        getRemainingMs={() => remainingMs(state, Date.now())}
        getCountdownMs={() => (state.countdownStartsAt ?? 0) - (Date.now() + state.clockOffsetMs)}
        onSettings={({ size, minutes }) => command({ type: "host.settings", data: { mode: SEA_MODE.id, groupSize: size, minutes, options: {} } })}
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
      {connection !== "open" && !over && <SeaNotice title="Mất kết nối" text="Đang nối lại. Các bạn vẫn chơi bình thường." action={{ label: "Thử lại ngay", onClick: retryNow }} />}
    </>
  );
}
