import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { preloadDragQuestionKinds } from "@/components/quiz/question-renderer";
import type { RoomSummary } from "@/features/games/game-types";
import { roomProblem } from "@/features/games/room-problem";
import { TownMatch, type TownMailbox } from "@/features/games/town/student/town-match";
import { TownCountdown, TownLobby, TownNotice, TownResult } from "@/features/games/town/student/town-screens";
import { TOWN_NAME } from "@/features/games/town/ui/town-copy";
import { GameExit } from "@/features/games/ui/game-exit";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/** Phố Tri Thức of one student, from the waiting room to the result. Loaded only for this game: the board brings three.js. */
export default function TownRoom({ roomId, room }: { roomId: string; room: RoomSummary | undefined }) {
  const mailbox = useRef<TownMailbox>(null);
  const { state, send, retryNow } = useGameSocket(roomId, (from, message) => mailbox.current?.receive(from, message));
  const navigate = useNavigate();
  const leave = () => void navigate({ href: studentPath("/games") });
  const toGames = { label: "Về trang trò chơi", onClick: leave };
  const { phase, connection, me, ended } = state;

  useEffect(() => preloadDragQuestionKinds(), []);
  useEffect(() => {
    if (state.error) toast.error(state.error.message);
  }, [state.error]);

  const playing = (phase === "RUNNING" || phase === "PAUSED") && me !== null;
  const problem = roomProblem(state);
  const lost = connection === "reconnecting" || connection === "failed" || problem !== null;
  let screen;
  if (phase === "CANCELLED") screen = <TownNotice backdrop title="Phòng đã hủy" text="Thầy cô đã đóng phòng này. Chờ mã phòng mới nhé." action={toGames} />;
  else if (ended) screen = <TownResult ended={ended} onLeave={leave} />;
  else if (playing) {
    screen = (
      <>
        <TownMatch ref={mailbox} roomId={roomId} state={state} me={me} send={send} />
        {phase === "PAUSED" && !lost && <TownNotice title="Thầy cô tạm dừng" text="Đồng hồ cũng dừng. Chờ một chút nhé." />}
      </>
    );
  } else if (phase === "LOBBY") screen = <TownLobby state={state} room={room} onLeave={leave} />;
  else if (phase === "COUNTDOWN") screen = <TownCountdown state={state} />;
  else if (phase === "ENDING") screen = <TownNotice backdrop title="Hết giờ!" text="Đang chốt kết quả…" />;
  else if (!lost) screen = <TownNotice backdrop title={TOWN_NAME} text="Đang vào phòng…" />;

  return (
    <>
      <Box sx={{ position: "fixed", inset: 0, overflow: "hidden", bgcolor: "grey.900" }}>
        {screen}
        {lost && !ended && phase !== "CANCELLED" && (
          problem
            ? <TownNotice title={problem.title} text={problem.text} action={{ label: "Thử lại", onClick: retryNow }} secondaryAction={toGames} />
            : <TownNotice title="Mất kết nối" text="Đang nối lại, bạn sẽ chơi tiếp từ chỗ cũ." action={{ label: "Thử lại ngay", onClick: retryNow }} secondaryAction={toGames} />
        )}
      </Box>
      <GameExit state={state} onLeave={leave} />
    </>
  );
}
