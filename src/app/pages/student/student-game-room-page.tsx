import Box from "@mui/material/Box";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { fetchGameRoom } from "@/features/games/game-api";
import { joinErrorText } from "@/features/games/room-problem";
import { HackRoom } from "@/features/games/hack/hack-room";
import { HackThemeProvider } from "@/features/games/hack/hack-theme";
import { RoutePendingSkeleton } from "@/routes/route-feedback";

// Brings three.js and the maps: only for this game.
const ClimbRoom = lazy(() => import("@/features/games/climb/student/climb-room"));
const SwingRoom = lazy(() => import("@/features/games/swing/student/swing-room"));
// Brings three.js, and only where the machine can draw 3D.
const TownRoom = lazy(() => import("@/features/games/town/student/town-room"));
// Dev-only visual preview with fixed states (no socket): /student/games/preview?screen=machine. Dropped from production builds.
const PreviewRoom = import.meta.env.DEV ? lazy(() => import("@/features/games/hack/dev/preview-room")) : null;

// Dev-only trial of the cliff swinging game: /student/games/swing.
const PreviewSwing = import.meta.env.DEV ? lazy(() => import("@/features/games/swing/dev/preview-swing")) : null;

/** /student/games/$roomId: lobby to result of one room (full screen, no portal shell). */
export function StudentGameRoomPage({ roomId }: { roomId: string }) {
  if (PreviewRoom && roomId === "preview") return <HackThemeProvider><Suspense fallback={null}><PreviewRoom /></Suspense></HackThemeProvider>;
  if (PreviewSwing && roomId === "swing") return <Suspense fallback={null}><PreviewSwing /></Suspense>;
  return <GameRoom key={roomId} roomId={roomId} />;
}

function GameRoom({ roomId }: { roomId: string }) {
  const room = useQuery({ queryKey: ["games", "room", roomId], queryFn: () => fetchGameRoom(roomId), staleTime: 60_000, retry: 1 });
  if (room.isPending) return <RoutePendingSkeleton />;
  if (room.isError) return <Box sx={{ p: 3 }}><ErgErrorState title="Chưa mở được phòng chơi" description={joinErrorText(room.error)} action={<ErgButton onClick={() => void room.refetch()} loading={room.isFetching}>Thử lại</ErgButton>} /></Box>;
  if (room.data.gameType === "CLIMB") return <Suspense fallback={<RoutePendingSkeleton />}><ClimbRoom roomId={roomId} room={room.data} /></Suspense>;
  if (room.data.gameType === "SWING") return <Suspense fallback={<RoutePendingSkeleton />}><SwingRoom roomId={roomId} room={room.data} /></Suspense>;
  if (room.data.gameType === "TOWN") return <Suspense fallback={<RoutePendingSkeleton />}><TownRoom roomId={roomId} room={room.data} /></Suspense>;
  return <HackThemeProvider><HackRoom roomId={roomId} /></HackThemeProvider>;
}

export default StudentGameRoomPage;
