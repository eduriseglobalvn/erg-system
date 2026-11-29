import { AssetListActions, AssetListView } from "@/features/ams/assets/asset-list-view";
import { AmsPageFrame } from "@/features/ams/components/ams-ui";

export function AssetListPage() {
  return (
    <AmsPageFrame actions={<AssetListActions />} crumb="Tài sản" title="Danh sách tài sản">
      <AssetListView />
    </AmsPageFrame>
  );
}
