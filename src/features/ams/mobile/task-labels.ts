import type { AmsTask } from "@/features/ams/api/ams-types";
import type { AmsTone } from "@/features/ams/utils/ams-format";

const STATUS: Record<AmsTask["status"], { label: string; tone: AmsTone }> = {
  todo: { label: "Chưa nhận", tone: "error" },
  doing: { label: "Đang xử lý", tone: "warning" },
  done: { label: "Đã xong", tone: "success" },
};
export const taskStatusLabel = (s: AmsTask["status"]) => STATUS[s].label;
export const taskStatusTone = (s: AmsTask["status"]) => STATUS[s].tone;
