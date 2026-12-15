import Box from "@mui/material/Box";

import { ErgButton, ErgEmptyState } from "@/components/erg-mui";
import { useAmsPublicAsset } from "@/features/ams/api/ams-query";
import { AmsKeyValue } from "@/features/ams/components/ams-ui";
import { MobileCard } from "@/features/ams/mobile/mobile-ui";
import { assetStatusLabel } from "@/features/ams/utils/ams-format";
import { ApiClientError } from "@/lib/api-client/errors";

/** What anyone scanning a linked label sees without signing in. Read-only: it never offers to book a machine. */
export function PublicLabelView({ token }: { token: string }) {
  const query = useAmsPublicAsset(token);
  const notFound = query.error instanceof ApiClientError && query.error.status === 404;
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
        <ErgEmptyState description={notFound ? "Tem này chưa gắn với thiết bị nào." : "Kiểm tra kết nối mạng rồi quét lại tem."} title={notFound ? "Không tìm thấy thiết bị" : "Chưa tải được thông tin"} />
      ) : null}
      {/* Always shown, so the page never reveals whether a label is blank. */}
      <ErgButton component="a" fullWidth href={`/login?redirect=${encodeURIComponent(`/t/${token}`)}`} sx={{ minHeight: 48, mt: 1 }} variant="text">Đăng nhập để nhập máy</ErgButton>
    </Box>
  );
}
