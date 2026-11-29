import { useParams } from "@tanstack/react-router";

import { MobileOnboardRoomView } from "@/features/ams/mobile/mobile-onboard-room-view";

export function MobileOnboardRoomPage() {
  const { roomId } = useParams({ strict: false }) as { roomId?: string };
  return <MobileOnboardRoomView roomId={roomId ?? ""} />;
}
