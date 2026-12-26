import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { preloadDragQuestionKinds } from "@/components/quiz/question-renderer";
import { DigMatch } from "@/features/games/dig/student/dig-match";
import { DIG_NAME, DigCountdown, DigLobby, DigNotice, DigResult } from "@/features/games/dig/ui/dig-look";
import type { RoomSummary } from "@/features/games/game-types";
import { roomProblem } from "@/features/games/room-problem";
import { GameExit } from "@/features/games/ui/game-exit";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/** Đảo Ẩn Số of one student, from the waiting room to the result. Loaded only for this game: the beach brings three.js. */
export default function DigRoom({ roomId, room }: { roomId: string; room: RoomSummary | undefined }) {
  const { state, send, retryNow } = useGameSocket(roomId);
  const navigate = useNavigate();
  const leave = () => void navigate({ href: studentPath("/games") });
  const toGames = { label: "Về trang trò chơi", onClick: leave };
  const { phase, connection, me, ended, dig } = state;

  useEffect(() => preloadDragQuestionKinds(), []);
  useEffect(() => {
    if (state.error) toast.error(state.error.message);
  }, [state.error]);

  const playing = (phase === "RUNNING" || phase === "PAUSED") && me !== null;
  const problem = roomProblem(state);
  const lost = connection === "reconnecting" || connection === "failed" || problem !== null;
  let screen;
  if (phase === "CANCELLED") screen = <DigNotice backdrop title="Phòng đã hủy" text="Thầy cô đã đóng phòng này. Chờ mã phòng mới nhé." action={toGames} />;
  else if (ended) screen = <DigResult ended={ended} onLeave={leave} />;
  else if (playing && dig) {
    screen = (
      <>
        <DigMatch state={state} view={dig} send={send} />
        {phase === "PAUSED" && !lost && <DigNotice title="Thầy cô tạm dừng" text="Đồng hồ cũng dừng. Chờ một chút nhé." />}
      </>
    );
  } else if (phase === "LOBBY") screen = <DigLobby state={state} room={room} onLeave={leave} />;
  else if (phase === "COUNTDOWN") screen = <DigCountdown state={state} />;
  else if (phase === "ENDING") screen = <DigNotice backdrop title="Hết giờ!" text="Đang chốt kết quả…" />;
  else if (!lost) screen = <DigNotice backdrop title={DIG_NAME} text={playing ? "Đang dựng bãi cát…" : "Đang vào phòng…"} />;

  return (
    <>
      <Box sx={{ position: "fixed", inset: 0, overflow: "hidden", bgcolor: "grey.900" }}>
        {screen}
        {lost && !ended && phase !== "CANCELLED" && (
          problem
            ? <DigNotice title={problem.title} text={problem.text} action={{ label: "Thử lại", onClick: retryNow }} secondaryAction={toGames} />
            : <DigNotice title="Mất kết nối" text="Đang nối lại, bãi cát của bạn vẫn còn nguyên." action={{ label: "Thử lại ngay", onClick: retryNow }} secondaryAction={toGames} />
        )}
      </Box>
      <GameExit state={state} onLeave={leave} />
    </>
  );
}
