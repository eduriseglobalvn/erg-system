import { useParams } from "@tanstack/react-router";

import { MobileSignView } from "@/features/ams/mobile/mobile-sign-view";

export function MobileSignPage() {
  const { movementId } = useParams({ strict: false }) as { movementId?: string };
  return <MobileSignView movementId={movementId ?? ""} />;
}
