import { useParams } from "@tanstack/react-router";

import { AssetDetailView } from "@/features/ams/assets/asset-detail-view";

export function AssetDetailPage() {
  const { assetId } = useParams({ strict: false }) as { assetId?: string };
  return <AssetDetailView assetId={assetId ?? ""} />;
}
