import { useParams } from "@tanstack/react-router";

import { MobileAssetView } from "@/features/ams/mobile/mobile-asset-view";

export function MobileAssetPage() {
  const { assetId } = useParams({ strict: false }) as { assetId?: string };
  return <MobileAssetView assetId={assetId ?? ""} />;
}
