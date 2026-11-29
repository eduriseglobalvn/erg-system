import { useParams } from "@tanstack/react-router";

import { MobileInstallView } from "@/features/ams/mobile/mobile-install-view";

export function MobileInstallPage() {
  const { movementId } = useParams({ strict: false }) as { movementId?: string };
  return <MobileInstallView movementId={movementId ?? ""} />;
}
