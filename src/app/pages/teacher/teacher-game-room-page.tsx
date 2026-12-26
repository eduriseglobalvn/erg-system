import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";

import { fetchGameRoomAsHost } from "@/features/games/game-api";
import { HackThemeProvider } from "@/features/games/hack/hack-theme";
import { HostRoom } from "@/features/games/teacher/host-room";
import { RoutePendingSkeleton } from "@/routes/route-feedback";

// Brings the maps: only for this game.
const ClimbHostRoom = lazy(() => import("@/features/games/climb/teacher/climb-host-room"));
const SwingHostRoom = lazy(() => import("@/features/games/swing/teacher/swing-host-room"));
const TownHostRoom = lazy(() => import("@/features/games/town/teacher/town-host-room"));
const DigHostRoom = lazy(() => import("@/features/games/dig/teacher/dig-host-room"));
const PopHostRoom = lazy(() => import("@/features/games/pop/teacher/pop-host-room"));
const SeaHostRoom = lazy(() => import("@/features/games/sea/teacher/sea-host-room"));
// Dev-only visual preview with fixed states (no socket): /teacher/games/preview?screen=live. Dropped from production builds.
const PreviewTeacher = import.meta.env.DEV ? lazy(() => import("@/features/games/teacher/dev/preview-teacher")) : null;

/** /teacher/games/$roomId: lobby, projector and final ranking of one room (full screen, no portal shell). */
export function TeacherGameRoomPage({ roomId }: { roomId: string }) {
  // The preview picks its own theme per screen (the picker, settings and list are the normal LMS look).
  if (PreviewTeacher && roomId === "preview") return <Suspense fallback={null}><PreviewTeacher /></Suspense>;
  return <GameRoom key={roomId} roomId={roomId} />;
}

function GameRoom({ roomId }: { roomId: string }) {
  const room = useQuery({ queryKey: ["games", "host-room", roomId], queryFn: () => fetchGameRoomAsHost(roomId), staleTime: 60_000, retry: 1 });
  if (room.isPending) return <RoutePendingSkeleton />;
  if (room.data?.gameType === "CLIMB") return <Suspense fallback={<RoutePendingSkeleton />}><ClimbHostRoom roomId={roomId} room={room.data} /></Suspense>;
  if (room.data?.gameType === "SWING") return <Suspense fallback={<RoutePendingSkeleton />}><SwingHostRoom roomId={roomId} room={room.data} /></Suspense>;
  if (room.data?.gameType === "TOWN") return <Suspense fallback={<RoutePendingSkeleton />}><TownHostRoom roomId={roomId} room={room.data} /></Suspense>;
  if (room.data?.gameType === "DIG") return <Suspense fallback={<RoutePendingSkeleton />}><DigHostRoom roomId={roomId} room={room.data} /></Suspense>;
  if (room.data?.gameType === "POP") return <Suspense fallback={<RoutePendingSkeleton />}><PopHostRoom roomId={roomId} room={room.data} /></Suspense>;
  if (room.data?.gameType === "SEA") return <Suspense fallback={<RoutePendingSkeleton />}><SeaHostRoom roomId={roomId} room={room.data} /></Suspense>;
  return <HackThemeProvider><HostRoom roomId={roomId} /></HackThemeProvider>;
}

export default TeacherGameRoomPage;
