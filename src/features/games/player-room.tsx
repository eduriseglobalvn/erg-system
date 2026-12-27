import { lazy, Suspense } from "react";

import type { RoomSummary } from "@/features/games/game-types";
import { HackRoom } from "@/features/games/hack/hack-room";
import { HackThemeProvider } from "@/features/games/hack/hack-theme";
import { RoutePendingSkeleton } from "@/routes/route-feedback";

// Each brings three.js or its maps: only for its own game.
const ROOMS = {
  CLIMB: lazy(() => import("@/features/games/climb/student/climb-room")),
  SWING: lazy(() => import("@/features/games/swing/student/swing-room")),
  TOWN: lazy(() => import("@/features/games/town/student/town-room")),
  DIG: lazy(() => import("@/features/games/dig/student/dig-room")),
  POP: lazy(() => import("@/features/games/pop/student/pop-room")),
  SEA: lazy(() => import("@/features/games/sea/student/sea-room")),
};

/** The game of a room as one of its players sees it. */
export function PlayerRoom({ room }: { room: RoomSummary }) {
  if (room.gameType === "HACK") return <HackThemeProvider><HackRoom roomId={room.id} room={room} /></HackThemeProvider>;
  const Room = ROOMS[room.gameType];
  return <Suspense fallback={<RoutePendingSkeleton />}><Room roomId={room.id} room={room} /></Suspense>;
}
