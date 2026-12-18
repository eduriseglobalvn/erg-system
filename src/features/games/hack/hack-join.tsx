import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { fetchOpenGameRoom, joinGameRoom } from "@/features/games/game-api";
import { gameName } from "@/features/games/teacher/game-catalog";
import { joinErrorText } from "@/features/games/room-problem";
import { JoinScreen } from "@/features/games/hack/screens/join-screen";
import { useHackPhone } from "@/features/games/hack/ui/hack-ui";
import { getCurrentAccount } from "@/platform/auth/api/auth-storage";
import { studentPath } from "@/platform/workspaces/workspace-paths";

/** 01 · Nhập mã phòng: trade the 4-digit code for a room id, then open the room. */
export function HackJoin() {
  const phone = useHackPhone();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const open = (roomId: string) => { void navigate({ href: studentPath(`/games/${encodeURIComponent(roomId)}`) }); };
  // Asked again every few seconds: a student waiting on this page sees the room the moment the teacher opens it.
  const room = useQuery({ queryKey: ["games", "open-room"], queryFn: fetchOpenGameRoom, refetchInterval: 6000, staleTime: 0, gcTime: 0 }).data;
  const join = useMutation({
    mutationKey: ["games", "join"],
    mutationFn: joinGameRoom,
    meta: { silent: true }, // the screen shows its own error line
    onSuccess: ({ roomId }) => open(roomId),
    onError: (failure) => setError(joinErrorText(failure)),
  });

  return (
    <JoinScreen
      phone={phone}
      studentName={getCurrentAccount()?.fullName ?? null}
      busy={join.isPending}
      error={error}
      openRoom={room ? { label: `${gameName(room.gameType)} · ${room.quizTitle}`, onEnter: () => open(room.id) } : null}
      onSubmit={(code) => { setError(null); join.mutate(code); }}
    />
  );
}
