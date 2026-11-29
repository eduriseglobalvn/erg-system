import { useParams } from "@tanstack/react-router";

import { MobileReportView } from "@/features/ams/mobile/mobile-report-view";

export function MobileReportPage() {
  const { assetId } = useParams({ strict: false }) as { assetId?: string };
  return <MobileReportView assetId={assetId ?? ""} />;
}
