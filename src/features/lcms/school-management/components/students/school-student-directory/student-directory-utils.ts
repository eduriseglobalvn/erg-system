import type { SchoolStatusTone } from "@/features/lcms/school-management/components/school-list-parts";
import type { SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";

export const studentStatusMeta: Record<SchoolStudent["status"], { label: string; tone: SchoolStatusTone }> = {
  studying: { label: "Đang học", tone: "success" },
  "at-risk": { label: "Cần hỗ trợ", tone: "warning" },
  inactive: { label: "Tạm ngưng", tone: "neutral" },
  left: { label: "Đã nghỉ học", tone: "neutral" },
  pending: { label: "Chờ PĐT duyệt", tone: "info" },
};
