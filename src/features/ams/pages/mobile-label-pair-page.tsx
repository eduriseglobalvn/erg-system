import { useParams } from "@tanstack/react-router";

import { MobileLabelPairView } from "@/features/ams/mobile/mobile-label-pair-view";

export function MobileLabelPairPage() {
  const { jobId } = useParams({ strict: false }) as { jobId?: string };
  return <MobileLabelPairView jobId={jobId ?? ""} />;
}
