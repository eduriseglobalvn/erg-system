import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { useCompanySettings } from "../../api/timekeeping-config-query";
import type { CompanySettings } from "../../api/timekeeping-types";

/** Loads the company rule. A manager of single schools gets 403: that is a permission state, not a failure. */
export function CompanySettingsGate({ children }: { children: (settings: CompanySettings) => ReactNode }) {
  const { data, error, refetch } = useCompanySettings();
  if ((error as { status?: number } | null)?.status === 403) {
    return <ErgEmptyState description="Ca làm việc và chính sách công áp dụng cho toàn công ty, chỉ người quản lý toàn hệ thống được xem và sửa." title="Bạn không có quyền xem phần này" />;
  }
  if (data) return <>{children(data)}</>;
  if (error) return <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được cấu hình chung của công ty." title="Có lỗi xảy ra" />;
  return <ErgSkeleton height={320} />;
}
