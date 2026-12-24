import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { preloadDragQuestionKinds } from "@/components/quiz/question-renderer";
import { ClimbMatch, type ClimbMailbox } from "@/features/games/climb/student/climb-match";
import { firstMap } from "@/features/games/climb/student/climb-run";
import { ClimbCountdown, ClimbLobby, ClimbNotice, ClimbResult } from "@/features/games/climb/student/climb-screens";
import type { RoomSummary } from "@/features/games/game-types";
import { roomProblem } from "@/features/games/room-problem";
import { GameExit } from "@/features/games/ui/game-exit";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/** The climbing game of one student, from the waiting room to the result. Loaded only for this game: it brings three.js. */
export default function ClimbRoom({ roomId, room }: { roomId: string; room: RoomSummary | undefined }) {
  const mailbox = useRef<ClimbMailbox>(null);
  const { state, send, retryNow } = useGameSocket(roomId, (from, message) => mailbox.current?.receive(from, message));
  const navigate = useNavigate();
  const leave = () => void navigate({ href: studentPath("/games") });
  const toGames = { label: "Về trang trò chơi", onClick: leave };
  const { phase, connection, me, ended } = state;
  const map = firstMap(state.settings);

  useEffect(() => preloadDragQuestionKinds(), []);
  useEffect(() => {
    if (state.error) toast.error(state.error.message);
  }, [state.error]);

  const playing = (phase === "RUNNING" || phase === "PAUSED") && me !== null;
  const problem = roomProblem(state);
  const lost = connection === "reconnecting" || connection === "failed" || problem !== null;
  let screen;
  if (phase === "CANCELLED") screen = <ClimbNotice map={map} title="Phòng đã hủy" text="Thầy cô đã đóng phòng này. Chờ mã phòng mới nhé." action={toGames} />;
  else if (ended) screen = <ClimbResult ended={ended} map={map} onLeave={leave} />;
  else if (playing) {
    screen = (
      <>
        <ClimbMatch ref={mailbox} state={state} me={me} send={send} />
        {phase === "PAUSED" && !lost && <ClimbNotice title="Thầy cô tạm dừng" text="Đồng hồ cũng dừng. Chờ một chút nhé." />}
      </>
    );
  } else if (phase === "LOBBY") screen = <ClimbLobby state={state} room={room} map={map} onLeave={leave} />;
  else if (phase === "COUNTDOWN") screen = <ClimbCountdown state={state} map={map} />;
  else if (phase === "ENDING") screen = <ClimbNotice map={map} title="Hết giờ!" text="Đang chốt kết quả…" />;
  else if (!lost) screen = <ClimbNotice map={map} title="Leo núi" text="Đang vào phòng…" />;

  return (
    <>
      <Box sx={{ position: "fixed", inset: 0, overflow: "hidden", bgcolor: "grey.900" }}>
        {screen}
        {lost && !ended && phase !== "CANCELLED" && (
          problem
            ? <ClimbNotice title={problem.title} text={problem.text} action={{ label: "Thử lại", onClick: retryNow }} secondaryAction={toGames} />
            : <ClimbNotice title="Mất kết nối" text="Đang nối lại, bạn sẽ leo tiếp từ chỗ cũ." action={{ label: "Thử lại ngay", onClick: retryNow }} secondaryAction={toGames} />
        )}
      </Box>
      <GameExit state={state} onLeave={leave} />
    </>
  );
}
