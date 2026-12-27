import Box from "@mui/material/Box";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { openPracticeRoom } from "@/features/games/game-api";
import { PracticeContext } from "@/features/games/game-seat";
import type { GameType } from "@/features/games/game-types";
import { PlayerRoom } from "@/features/games/player-room";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { RoutePendingSkeleton } from "@/routes/route-feedback";

/** /teacher/games/practice/$game: the teacher plays one match alone, with sample questions, as a student would. */
export function TeacherGamePracticePage({ game }: { game: GameType }) {
  const navigate = useNavigate();
  // A query, though it opens a room: one for as long as the page is up, a new one (in place of the old) each time it is opened.
  const room = useQuery({ queryKey: ["games", "practice", game], queryFn: () => openPracticeRoom(game), staleTime: Infinity, gcTime: 0, retry: 1 });
  if (room.isPending) return <RoutePendingSkeleton />;
  if (room.isError) {
    return (
      <Box sx={{ p: 3 }}>
        <ErgErrorState
          title="Chưa mở được ván chơi thử"
          description="Kiểm tra mạng rồi thử lại. Nếu vẫn vậy, báo quản trị."
          action={
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
              <ErgButton onClick={() => void room.refetch()} loading={room.isFetching}>Thử lại</ErgButton>
              <ErgButton variant="outlined" onClick={() => void navigate({ href: teacherPath("/games") })}>Về trang trò chơi</ErgButton>
            </Box>
          }
        />
      </Box>
    );
  }
  return <PracticeContext value><PlayerRoom key={room.data.id} room={room.data} /></PracticeContext>;
}

export default TeacherGamePracticePage;
