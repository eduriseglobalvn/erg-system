import type { SchoolStatusTone } from "@/features/lcms/school-management/components/school-list-parts";
import type { SchoolStatus } from "@/features/lcms/school-management/types/school-management-types";

/** Wording and colour of each school status. */
export const schoolStatusMeta: Record<SchoolStatus, { label: string; tone: SchoolStatusTone }> = {
  active: { label: "Đang vận hành", tone: "success" },
  onboarding: { label: "Đang triển khai", tone: "warning" },
  paused: { label: "Tạm dừng", tone: "neutral" },
  archived: { label: "Đã lưu trữ", tone: "neutral" },
};
