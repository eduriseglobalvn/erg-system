import type { AmsIncident, AmsMovement, AssetOwnership, AssetStatus } from "@/features/ams/api/ams-types";

const vnd = new Intl.NumberFormat("vi-VN");

/** 12150000 -> "12.150.000đ"; null/NaN -> "—". */
export function formatVnd(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? "—" : `${vnd.format(value)}đ`;
}

export type AmsTone = "success" | "warning" | "error" | "info" | "neutral";

const ASSET_STATUS: Record<AssetStatus, { label: string; tone: AmsTone }> = {
  in_stock: { label: "Trong kho", tone: "info" },
  deployed: { label: "Đang sử dụng", tone: "success" },
  in_repair: { label: "Đang sửa chữa", tone: "warning" },
  lent: { label: "Cho mượn", tone: "info" },
  lost: { label: "Mất", tone: "error" },
  retired: { label: "Đã thanh lý", tone: "neutral" },
};

export const assetStatusLabel = (status: AssetStatus) => ASSET_STATUS[status].label;
export const assetStatusTone = (status: AssetStatus) => ASSET_STATUS[status].tone;

const OWNERSHIP: Record<AssetOwnership, string> = {
  unassigned: "Chưa phân loại",
  partnership: "Liên kết",
  rental: "Cho thuê",
  sold: "Đã bán",
};
export const ownershipLabel = (ownership: AssetOwnership) => OWNERSHIP[ownership];

const MOVEMENT_KIND: Record<AmsMovement["kind"], string> = {
  handover: "Bàn giao",
  recall: "Thu hồi",
  transfer: "Điều chuyển",
  lend: "Cho mượn",
};
export const movementKindLabel = (kind: AmsMovement["kind"]) => MOVEMENT_KIND[kind];

const MOVEMENT_STATUS: Record<AmsMovement["status"], string> = {
  draft: "Nháp",
  pending_approval: "Chờ duyệt",
  approved: "Đã duyệt",
  installing: "Đang lắp đặt",
  signed: "Đã ký biên bản",
  cancelled: "Đã huỷ",
};
export const movementStatusLabel = (status: AmsMovement["status"]) => MOVEMENT_STATUS[status];

const INCIDENT_STATUS: Record<AmsIncident["status"], string> = {
  open: "Mới báo",
  assigned: "Đã giao",
  in_progress: "Đang xử lý",
  waiting_parts: "Chờ linh kiện",
  resolved: "Đã xong",
};
export const incidentStatusLabel = (status: AmsIncident["status"]) => INCIDENT_STATUS[status];

/** "/assets" and "/ams/assets" both give "/ams/assets" (same idempotence as teacherPath). */
export function amsPath(sub: string): string {
  const path = sub.startsWith("/") ? sub : `/${sub}`;
  if (path === "/ams" || path.startsWith("/ams/")) return path;
  return path === "/" ? "/ams" : `/ams${path}`;
}
