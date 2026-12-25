import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { preloadDragQuestionKinds } from "@/components/quiz/question-renderer";
import type { RoomSummary } from "@/features/games/game-types";
import { roomProblem } from "@/features/games/room-problem";
import { SeaMatch } from "@/features/games/sea/student/sea-match";
import { SeaCountdown, SeaLobby, SeaNotice, SeaResult } from "@/features/games/sea/student/sea-screens";
import { SEA_NAME } from "@/features/games/sea/ui/sea-copy";
import { GameExit } from "@/features/games/ui/game-exit";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/** A shell asked for twice, or after the last one was fired for the player: nothing the player needs to read. */
const QUIET = ["NO_SHELL", "BAD_CELL", "BAD_TARGET", "NOT_PLACING", "ROOM_PAUSED"];

/** Hải Chiến Tri Thức of one student, from the waiting room to the result. Loaded only for this game: the sea brings three.js. */
export default function SeaRoom({ roomId, room }: { roomId: string; room: RoomSummary | undefined }) {
  const { state, send, retryNow } = useGameSocket(roomId);
  const navigate = useNavigate();
  const leave = () => void navigate({ href: studentPath("/games") });
  const toGames = { label: "Về trang trò chơi", onClick: leave };
  const { phase, connection, me, ended } = state;

  useEffect(() => preloadDragQuestionKinds(), []);
  useEffect(() => {
    if (state.error && !QUIET.includes(state.error.code)) toast.error(state.error.message);
  }, [state.error]);

  const playing = (phase === "RUNNING" || phase === "PAUSED") && me !== null;
  const problem = roomProblem(state);
  const lost = connection === "reconnecting" || connection === "failed" || problem !== null;
  let screen;
  if (phase === "CANCELLED") screen = <SeaNotice backdrop title="Phòng đã hủy" text="Thầy cô đã đóng phòng này. Chờ mã phòng mới nhé." action={toGames} />;
  else if (ended) screen = <SeaResult ended={ended} onLeave={leave} />;
  else if (playing) {
    screen = (
      <>
        <SeaMatch state={state} send={send} />
        {phase === "PAUSED" && !lost && <SeaNotice title="Thầy cô tạm dừng" text="Đồng hồ cũng dừng. Chờ một chút nhé." />}
      </>
    );
  } else if (phase === "LOBBY") screen = <SeaLobby state={state} room={room} onLeave={leave} />;
  else if (phase === "COUNTDOWN") screen = <SeaCountdown state={state} />;
  else if (phase === "ENDING") screen = <SeaNotice backdrop title="Hết giờ!" text="Đang chốt kết quả…" />;
  else if (!lost) screen = <SeaNotice backdrop title={SEA_NAME} text="Đang vào phòng…" />;

  return (
    <>
      <Box sx={{ position: "fixed", inset: 0, overflow: "hidden", bgcolor: "grey.900" }}>
        {screen}
        {lost && !ended && phase !== "CANCELLED" && (
          problem
            ? <SeaNotice title={problem.title} text={problem.text} action={{ label: "Thử lại", onClick: retryNow }} secondaryAction={toGames} />
            : <SeaNotice title="Mất kết nối" text="Đang nối lại, bạn sẽ chơi tiếp từ chỗ cũ." action={{ label: "Thử lại ngay", onClick: retryNow }} secondaryAction={toGames} />
        )}
      </Box>
      <GameExit state={state} onLeave={leave} />
    </>
  );
}
