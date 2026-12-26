import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { ClientMessage, RoomSummary } from "@/features/games/game-types";
import { PopNotice } from "@/features/games/pop/student/pop-screens";
import { PopHostView } from "@/features/games/pop/teacher/pop-host-view";
import { readPopRoom } from "@/features/games/pop/teacher/read-pop-room";
import { POP_NAME } from "@/features/games/pop/ui/pop-copy";
import { remainingMs } from "@/features/games/room-state";
import { newGameHref } from "@/features/games/teacher/game-catalog";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

/** The teacher's control room of Đại Chiến Bóng Nước: socket state in, commands out. */
export default function PopHostRoom({ roomId, room: summary }: { roomId: string; room: RoomSummary }) {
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
  const room = readPopRoom(state, summary);
  const over = phase === "ENDED" || phase === "CANCELLED";
  if (phase === null) {
    return connection === "failed"
      ? <PopNotice title="Không vào được phòng" text="Phòng đã đóng, hoặc đang mở ở máy khác." action={{ label: "Thử lại", onClick: retryNow }} />
      : <PopNotice title={POP_NAME} text="Đang kết nối phòng…" />;
  }
  return (
    <>
      <PopHostView
        room={room}
        joinUrl={`${window.location.origin}${studentPath(`/games/${encodeURIComponent(roomId)}`)}`}
        timeUp={!stopped}
        getRemainingMs={() => remainingMs(state, Date.now())}
        getCountdownMs={() => (state.countdownStartsAt ?? 0) - (Date.now() + state.clockOffsetMs)}
        onSettings={({ teamSize, minutes }) => command({ type: "host.settings", data: { mode: "TEAM", groupSize: teamSize, minutes, options: {} } })}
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
      {connection !== "open" && !over && <PopNotice over title="Mất kết nối" text="Đang nối lại. Các bạn vẫn chơi bình thường." action={{ label: "Thử lại ngay", onClick: retryNow }} />}
    </>
  );
}
