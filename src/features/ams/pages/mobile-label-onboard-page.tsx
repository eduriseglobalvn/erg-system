import { useParams } from "@tanstack/react-router";

import { MobileLabelOnboardView } from "@/features/ams/mobile/mobile-label-onboard-view";

export function MobileLabelOnboardPage() {
  const { token } = useParams({ strict: false }) as { token?: string };
  return <MobileLabelOnboardView token={token ?? ""} />;
}
