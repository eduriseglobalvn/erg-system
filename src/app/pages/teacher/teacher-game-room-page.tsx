import { lazy, Suspense } from "react";

import { HackThemeProvider } from "@/features/games/hack/hack-theme";
import { HostRoom } from "@/features/games/teacher/host-room";

// Dev-only visual preview with fixed states (no socket): /teacher/games/preview?screen=live. Dropped from production builds.
const PreviewTeacher = import.meta.env.DEV ? lazy(() => import("@/features/games/teacher/dev/preview-teacher")) : null;
// Dev-only trial of the teacher's screens of the climbing game: /teacher/games/climb.
const PreviewClimbHost = import.meta.env.DEV ? lazy(() => import("@/features/games/climb/dev/preview-host")) : null;

/** /teacher/games/$roomId: lobby, projector and final ranking of one room (full screen, no portal shell). */
export function TeacherGameRoomPage({ roomId }: { roomId: string }) {
  // The preview picks its own theme per screen (the picker, settings and list are the normal LMS look).
  if (PreviewTeacher && roomId === "preview") return <Suspense fallback={null}><PreviewTeacher /></Suspense>;
  if (PreviewClimbHost && roomId === "climb") return <Suspense fallback={null}><PreviewClimbHost /></Suspense>;
  return (
    <HackThemeProvider>
      <HostRoom key={roomId} roomId={roomId} />
    </HackThemeProvider>
  );
}

export default TeacherGameRoomPage;
