import type { AmsAsset, AmsAssetBulkChanges, AssetOwnership } from "@/features/ams/api/ams-types";
import { formatDateVi } from "@/domain/formatters/format-date";
import { formatVnd, ownershipLabel } from "@/features/ams/utils/ams-format";

/** Only these fields may change in bulk. School, room and seat are deliberately absent: they move by voucher. */
export type BulkField = "ownership" | "contractId" | "ownerUserName" | "depreciationMonths" | "warrantyUntil" | "cost" | "note";
export type BulkDraft = { on: Partial<Record<BulkField, boolean>>; values: Partial<Record<BulkField, string>> };

/** Ticked fields become `changes`; `incomplete` is true when a ticked field has no value yet. */
export function draftToChanges(draft: BulkDraft): { changes: AmsAssetBulkChanges; incomplete: boolean } {
  const changes: Record<string, unknown> = {};
  let incomplete = false;
  for (const field of Object.keys(draft.on) as BulkField[]) {
    if (!draft.on[field]) continue;
    const raw = (draft.values[field] ?? "").trim();
    const numeric = field === "cost" || field === "depreciationMonths";
    if (!raw || (numeric && !(Number(raw) > 0))) incomplete = true;
    else changes[field] = numeric ? Number(raw) : raw;
  }
  return { changes: changes as AmsAssetBulkChanges, incomplete: incomplete || Object.keys(changes).length === 0 };
}

export function skipReason(a: AmsAsset): string | null {
  if (a.status === "in_repair") return "Đang sửa chữa";
  if (a.status === "retired") return "Đã thanh lý";
  if (a.status === "lost") return "Thất lạc";
  if (a.ownership === "sold") return "Đã bán";
  return null;
}

export function buildPlan(assets: AmsAsset[]) {
  const skipped = assets.flatMap((asset) => {
    const reason = skipReason(asset);
    return reason ? [{ asset, reason }] : [];
  });
  return { changeable: assets.filter((a) => !skipReason(a)), skipped };
}

/** "Hình thức: Chưa phân loại → Cho thuê" lines for the preview. */
export function describeChanges(a: AmsAsset, c: AmsAssetBulkChanges, contractCode: (id: string) => string): string[] {
  const out: string[] = [];
  if (c.ownership) out.push(`Hình thức: ${ownershipLabel(a.ownership)} → ${ownershipLabel(c.ownership as AssetOwnership)}`);
  if (c.contractId) out.push(`Hợp đồng: ${a.contractCode ?? "Không"} → ${contractCode(c.contractId)}`);
  if (c.ownerUserName) out.push(`Phụ trách: ${a.ownerUserName ?? "Không"} → ${c.ownerUserName}`);
  if (c.depreciationMonths) out.push(`Khấu hao: ${c.depreciationMonths} tháng`);
  if (c.warrantyUntil) out.push(`Bảo hành đến: ${formatDateVi(a.warrantyUntil) || "—"} → ${formatDateVi(c.warrantyUntil) || c.warrantyUntil}`);
  if (c.cost != null) out.push(`Nguyên giá: ${formatVnd(a.cost)} → ${formatVnd(c.cost)}`);
  if (c.note) out.push(`Ghi chú: ${c.note}`);
  return out;
}
