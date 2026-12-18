import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { fetchOpenGameRoom, joinGameRoom } from "@/features/games/game-api";
import { joinErrorText } from "@/features/games/room-problem";
import { GAMES, gameName } from "@/features/games/teacher/game-catalog";
import { GameJoin } from "@/features/games/ui/game-join";
import { getCurrentAccount } from "@/platform/auth/api/auth-storage";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/** /student/games: the room the teacher has open, or the room code (full screen, no portal shell). */
export function StudentGamesPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const open = (roomId: string) => { void navigate({ href: studentPath(`/games/${encodeURIComponent(roomId)}`) }); };
  // Asked again every few seconds: a student waiting on this page sees the room the moment the teacher opens it.
  const room = useQuery({ queryKey: ["games", "open-room"], queryFn: fetchOpenGameRoom, refetchInterval: 6000, staleTime: 0, gcTime: 0 }).data;
  const join = useMutation({
    mutationKey: ["games", "join"],
    mutationFn: joinGameRoom,
    meta: { silent: true }, // the page shows its own error line
    onSuccess: ({ roomId }) => open(roomId),
    onError: (failure) => setError(joinErrorText(failure)),
  });

  return (
    <GameJoin
      studentName={getCurrentAccount()?.fullName ?? null}
      openRoom={room ? { game: gameName(room.gameType), logo: GAMES[room.gameType]?.logo, quizTitle: room.quizTitle, onEnter: () => open(room.id) } : null}
      busy={join.isPending}
      error={error}
      homeHref={studentPath("/")}
      onSubmit={(code) => { setError(null); join.mutate(code); }}
    />
  );
}

export default StudentGamesPage;
