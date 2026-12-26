import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { preloadDragQuestionKinds } from "@/components/quiz/question-renderer";
import type { RoomSummary } from "@/features/games/game-types";
import { PopMatch, type PopMailbox } from "@/features/games/pop/student/pop-match";
import { PopCountdown, PopLobby, PopNotice, PopResult } from "@/features/games/pop/student/pop-screens";
import { POP_NAME } from "@/features/games/pop/ui/pop-copy";
import { roomProblem } from "@/features/games/room-problem";
import { GameExit } from "@/features/games/ui/game-exit";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/** Đại Chiến Bóng Nước of one student, from the waiting room to the result. Loaded only for this game: the board brings three.js. */
export default function PopRoom({ roomId, room }: { roomId: string; room: RoomSummary | undefined }) {
  const mailbox = useRef<PopMailbox>(null);
  const { state, send, retryNow } = useGameSocket(roomId, undefined, (type, data) => mailbox.current?.receive(type, data));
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
  if (phase === "CANCELLED") screen = <PopNotice title="Phòng đã hủy" text="Thầy cô đã đóng phòng này. Chờ mã phòng mới nhé." action={toGames} />;
  else if (ended) screen = <PopResult ended={ended} onLeave={leave} />;
  else if (playing) {
    screen = (
      <>
        <PopMatch ref={mailbox} state={state} me={me} send={send} />
        {phase === "PAUSED" && !lost && <PopNotice over title="Thầy cô tạm dừng" text="Đồng hồ cũng dừng. Chờ một chút nhé." />}
      </>
    );
  } else if (phase === "LOBBY") screen = <PopLobby state={state} room={room} onLeave={leave} />;
  else if (phase === "COUNTDOWN") screen = <PopCountdown state={state} />;
  else if (phase === "ENDING") screen = <PopNotice title="Hết giờ!" text="Đang chốt kết quả…" />;
  else if (!lost) screen = <PopNotice title={POP_NAME} text="Đang vào phòng…" />;

  return (
    <>
      <Box sx={{ position: "fixed", inset: 0, overflow: "hidden", bgcolor: "grey.900" }}>
        {screen}
        {lost && !ended && phase !== "CANCELLED" && (
          problem
            ? <PopNotice over={playing} title={problem.title} text={problem.text} action={{ label: "Thử lại", onClick: retryNow }} secondaryAction={toGames} />
            : <PopNotice over={playing} title="Mất kết nối" text="Đang nối lại. Điểm và sức mạnh của bạn được giữ." action={{ label: "Thử lại ngay", onClick: retryNow }} secondaryAction={toGames} />
        )}
      </Box>
      <GameExit state={state} onLeave={leave} />
    </>
  );
}
