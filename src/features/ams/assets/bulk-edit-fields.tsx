import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgSelect, ErgTextField } from "@/components/erg-mui";
import type { AmsContract, AssetOwnership } from "@/features/ams/api/ams-types";
import type { BulkDraft, BulkField } from "@/features/ams/assets/bulk-edit-plan";
import { AmsCard } from "@/features/ams/components/ams-ui";
import { ownershipLabel } from "@/features/ams/utils/ams-format";

const OWNERSHIPS: AssetOwnership[] = ["unassigned", "partnership", "rental", "sold"];
const rowSx = { alignItems: "center", display: "grid", gap: 1.5, gridTemplateColumns: "40px minmax(0, 1fr) minmax(0, 1.2fr)", py: 1 } as const;

/** Step 2 "Đổi gì": only ticked rows are changed. Location is not offered here. */
export function BulkEditFields({
  draft,
  onChange,
  contracts,
  showCost,
}: {
  draft: BulkDraft;
  onChange: (next: BulkDraft) => void;
  contracts: AmsContract[];
  showCost: boolean;
}) {
  const set = (field: BulkField, value: string) => onChange({ ...draft, values: { ...draft.values, [field]: value } });
  const toggle = (field: BulkField, on: boolean) => onChange({ ...draft, on: { ...draft.on, [field]: on } });

  const row = (field: BulkField, label: string, input: (disabled: boolean) => ReactNode) => (
    <Box key={field} sx={rowSx}>
      <Checkbox checked={Boolean(draft.on[field])} slotProps={{ input: { "aria-label": `Đổi ${label}` } }} onChange={(e) => toggle(field, e.target.checked)} />
      <Typography variant="subtitle2">{label}</Typography>
      {input(!draft.on[field])}
    </Box>
  );
  const text = (field: BulkField, label: string, type = "text") => (disabled: boolean) => (
    <ErgTextField disabled={disabled} onChange={(e) => set(field, e.target.value)} size="small" slotProps={{ htmlInput: { "aria-label": `${label} mới` }, inputLabel: { shrink: true } }} type={type} value={draft.values[field] ?? ""} />
  );

  return (
    <AmsCard subtitle="Chỉ ô được tích mới bị đổi, ô khác giữ nguyên" title="2 · Đổi gì">
      {row("ownership", "Hình thức", (disabled) => (
        <ErgSelect disabled={disabled} slotProps={{ htmlInput: { "aria-label": "Hình thức mới" } }} onChange={(e) => set("ownership", e.target.value)} options={OWNERSHIPS.map((o) => ({ value: o, label: ownershipLabel(o) }))} size="small" value={draft.values.ownership ?? ""} />
      ))}
      {row("contractId", "Hợp đồng", (disabled) => (
        <ErgSelect disabled={disabled} slotProps={{ htmlInput: { "aria-label": "Hợp đồng mới" } }} onChange={(e) => set("contractId", e.target.value)} options={contracts.map((c) => ({ value: c.id, label: `${c.code} · ${c.schoolName}` }))} size="small" value={draft.values.contractId ?? ""} />
      ))}
      {row("ownerUserName", "Nhân viên IT phụ trách", text("ownerUserName", "Nhân viên"))}
      {row("depreciationMonths", "Thời gian khấu hao (tháng)", text("depreciationMonths", "Số tháng", "number"))}
      {row("warrantyUntil", "Bảo hành đến", text("warrantyUntil", "Ngày", "date"))}
      {showCost ? row("cost", "Nguyên giá (chỉ Admin)", text("cost", "Giá", "number")) : null}
      {row("note", "Thêm ghi chú", text("note", "Ghi chú"))}
      <Alert severity="warning" sx={{ mt: 1.5 }}>
        <b>Trường, phòng, vị trí không sửa ở đây.</b> Đổi chỗ thì phải qua phiếu bàn giao, thu hồi hoặc luân chuyển để có biên bản.
      </Alert>
    </AmsCard>
  );
}
