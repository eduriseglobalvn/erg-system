import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { preloadDragQuestionKinds } from "@/components/quiz/question-renderer";
import type { RoomSummary } from "@/features/games/game-types";
import { SwingMatch } from "@/features/games/swing/student/swing-match";
import { SwingCountdown, SwingLobby, SwingNotice, SwingResult } from "@/features/games/swing/student/swing-screens";
import { GameExit } from "@/features/games/ui/game-exit";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath } from "@/platform/workspaces/workspace-paths";

const ignore = () => {};

/** The swing game of one student, from the waiting room to the result. Loaded only for this game: it brings three.js. */
export default function SwingRoom({ roomId, room }: { roomId: string; room: RoomSummary | undefined }) {
  // Players never message each other in this game.
  const { state, send, retryNow } = useGameSocket(roomId, ignore);
  const navigate = useNavigate();
  const leave = () => void navigate({ href: studentPath("/games") });
  const toGames = { label: "Về trang trò chơi", onClick: leave };
  const { phase, connection, me, ended } = state;

  useEffect(() => preloadDragQuestionKinds(), []);
  useEffect(() => {
    if (state.error) toast.error(state.error.message);
  }, [state.error]);

  const playing = (phase === "RUNNING" || phase === "PAUSED") && me !== null;
  const lost = connection === "reconnecting" || connection === "failed";
  let screen;
  if (phase === "CANCELLED") screen = <SwingNotice backdrop title="Phòng đã hủy" text="Thầy cô đã đóng phòng này. Chờ mã phòng mới nhé." action={toGames} />;
  else if (ended) screen = <SwingResult ended={ended} onLeave={leave} />;
  else if (playing) {
    screen = (
      <>
        <SwingMatch roomId={roomId} state={state} me={me} send={send} />
        {phase === "PAUSED" && !lost && <SwingNotice title="Thầy cô tạm dừng" text="Đồng hồ cũng dừng. Chờ một chút nhé." />}
      </>
    );
  } else if (phase === "LOBBY") screen = <SwingLobby state={state} room={room} onLeave={leave} />;
  else if (phase === "COUNTDOWN") screen = <SwingCountdown state={state} />;
  else if (phase === "ENDING") screen = <SwingNotice backdrop title="Hết giờ!" text="Đang chốt kết quả…" />;
  else if (!lost) screen = <SwingNotice backdrop title="Vượt vách" text="Đang vào phòng…" />;

  return (
    <>
      <Box sx={{ position: "fixed", inset: 0, overflow: "hidden", bgcolor: "grey.900" }}>
        {screen}
        {lost && !ended && phase !== "CANCELLED" && (
          connection === "failed"
            ? <SwingNotice title="Không vào được phòng" text="Phòng đã đóng, hoặc tài khoản này đang mở ở máy khác." action={{ label: "Thử lại", onClick: retryNow }} secondaryAction={toGames} />
            : <SwingNotice title="Mất kết nối" text="Đang nối lại, bạn sẽ leo tiếp từ chỗ cũ." action={{ label: "Thử lại ngay", onClick: retryNow }} secondaryAction={toGames} />
        )}
      </Box>
      <GameExit state={state} onLeave={leave} />
    </>
  );
}
