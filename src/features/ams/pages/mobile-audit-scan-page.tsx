import { useParams } from "@tanstack/react-router";

import { MobileAuditScanView } from "@/features/ams/mobile/mobile-audit-scan-view";

export function MobileAuditScanPage() {
  const { roundId, roomId } = useParams({ strict: false }) as { roundId?: string; roomId?: string };
  return <MobileAuditScanView roundId={roundId ?? ""} roomId={roomId ?? ""} />;
}
