import { useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgMetricStrip } from "@/components/erg-mui";
import { useAmsSchool } from "@/features/ams/api/ams-query";
import { AmsCard } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { formatVnd } from "@/features/ams/utils/ams-format";

/**
 * The school's equipment as the asset portal knows it, for screens outside that portal (the LMS school page).
 * Shown only to accounts that may open the asset portal's school pages; money only with the right to see it.
 */
export function SchoolAssetsCard({ schoolId }: { schoolId: string }) {
  const { canOpen, canSeeTotals } = useAmsAccess();
  if (!canOpen("/ams/schools")) return null;
  return <SchoolAssetsFigures canSeeTotals={canSeeTotals} schoolId={schoolId} />;
}

function SchoolAssetsFigures({ canSeeTotals, schoolId }: { canSeeTotals: boolean; schoolId: string }) {
  const navigate = useNavigate();
  const { data: school } = useAmsSchool(schoolId);
  if (!school) return null;
  return (
    <AmsCard
      action={
        <ErgButton onClick={() => void navigate({ to: "/ams/schools/$schoolId", params: { schoolId } })} size="small" variant="outlined">
          Mở trong cổng Thiết bị
        </ErgButton>
      }
      subtitle="Máy móc ERG đang đặt tại trường, lấy từ cổng quản lý tài sản"
      title="Thiết bị tại trường"
    >
      <ErgMetricStrip
        items={[
          { label: "Thiết bị", value: school.assetCount },
          { label: "Phòng máy", value: school.roomCount },
          { label: "Sự cố đang mở", value: school.openIncidents },
          ...(canSeeTotals && school.cost != null
            ? [
                { label: "Đã đầu tư", value: formatVnd(school.cost) },
                { label: "Giá trị còn lại", value: formatVnd(school.bookValue ?? 0) },
              ]
            : []),
        ]}
      />
    </AmsCard>
  );
}
