import Box from "@mui/material/Box";

import { ErgEmptyState } from "@/components/erg-mui";
import { useAmsPublicAsset } from "@/features/ams/api/ams-query";
import { AmsKeyValue } from "@/features/ams/components/ams-ui";
import { MobileCard } from "@/features/ams/mobile/mobile-ui";
import { assetStatusLabel } from "@/features/ams/utils/ams-format";
import { ApiClientError } from "@/lib/api-client/errors";

/** What anyone scanning a linked label sees without signing in. Read-only: it never offers to book a machine. */
export function PublicLabelView({ token }: { token: string }) {
  const query = useAmsPublicAsset(token);
  const notFound = query.error instanceof ApiClientError ? query.error.status === 404 : Boolean(query.error);
  return (
    <Box sx={{ mx: "auto", maxWidth: 480, p: 2 }}>
      {query.data ? (
        <MobileCard title={query.data.code}>
          <AmsKeyValue label="Thiết bị" value={query.data.model} />
          <AmsKeyValue label="Loại" value={query.data.categoryName} />
          <AmsKeyValue label="Trường" value={query.data.schoolName} />
          <AmsKeyValue label="Tình trạng" value={assetStatusLabel(query.data.status)} />
        </MobileCard>
      ) : query.isError ? (
        <ErgEmptyState description={notFound ? "Tem này chưa gắn với thiết bị nào." : "Có lỗi xảy ra, thử quét lại sau."} title={notFound ? "Không tìm thấy thiết bị" : "Chưa tải được thông tin"} />
      ) : null}
    </Box>
  );
}
