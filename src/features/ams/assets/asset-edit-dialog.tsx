import { useState } from "react";

import { ErgSelect, ErgTextField } from "@/components/erg-mui";
import { useAmsUpdateAssetMutation } from "@/features/ams/api/ams-query";
import type { AmsAsset, AmsAssetPatch, AssetStatus } from "@/features/ams/api/ams-types";
import { AmsDateField, AmsFormDialog, AmsMoneyField, parseCount, parseVnd } from "@/features/ams/components/ams-form";
import { StaffPicker, type AmsHolder } from "@/features/ams/components/staff-picker";
import { assetStatusLabel } from "@/features/ams/utils/ams-format";

/**
 * The statuses a person may set by hand from the current one. Moving a machine is the job of a handover or recall,
 * so a machine standing at a school never goes back to stock here (the server refuses it too).
 */
export function statusChoices(asset: Pick<AmsAsset, "status" | "schoolId">): AssetStatus[] {
  const { status, schoolId } = asset;
  const gone = status === "lost" || status === "retired";
  const next: AssetStatus[] = [status];
  if (!gone && status !== "lent" && status !== "in_repair") next.push("in_repair");
  if (schoolId && (status === "in_repair" || gone)) next.push("deployed");
  if (!schoolId && status !== "lent" && status !== "in_stock") next.push("in_stock");
  if (status !== "lost") next.push("lost");
  if (status !== "retired") next.push("retired");
  return next;
}

export interface AssetEditValues {
  model: string;
  serial: string;
  status: AssetStatus;
  warrantyUntil: string;
  note: string;
  holder: AmsHolder | null;
  cost: number | null;
  months: number | null;
  purchaseDate: string;
  acceptanceDate: string;
}

/** What changed, as a PATCH. A field emptied in the form goes into `clear`; leaving it out would keep the old value. */
export function assetPatch(asset: AmsAsset, v: AssetEditValues, canEditCost: boolean): AmsAssetPatch {
  const patch: AmsAssetPatch = {};
  const clear: NonNullable<AmsAssetPatch["clear"]> = [];
  if (v.model.trim() !== asset.model) patch.model = v.model.trim();
  if (v.serial.trim() !== (asset.serial ?? "")) patch.serial = v.serial.trim();
  if (v.status !== asset.status) patch.status = v.status;
  if (!v.warrantyUntil && asset.warrantyUntil) clear.push("warrantyUntil");
  else if (v.warrantyUntil && v.warrantyUntil !== asset.warrantyUntil) patch.warrantyUntil = v.warrantyUntil;
  if (v.note.trim() !== (asset.note ?? "")) patch.note = v.note.trim();
  if ((v.holder?.id ?? null) !== asset.ownerUserId || (v.holder?.name ?? null) !== asset.ownerUserName) {
    if (v.holder?.id) patch.ownerUserId = v.holder.id;
    else patch.ownerUserName = v.holder?.name ?? "";
  }
  if (canEditCost) {
    if (v.cost == null && asset.cost != null) clear.push("cost");
    else if (v.cost != null && v.cost !== asset.cost) patch.cost = v.cost;
    if (v.months == null && asset.depreciationMonths != null) clear.push("depreciationMonths");
    else if (v.months != null && v.months !== asset.depreciationMonths) patch.depreciationMonths = v.months;
    if (!v.purchaseDate && asset.purchaseDate) clear.push("purchaseDate");
    else if (v.purchaseDate && v.purchaseDate !== asset.purchaseDate) patch.purchaseDate = v.purchaseDate;
    if (!v.acceptanceDate && asset.acceptanceDate) clear.push("acceptanceDate");
    else if (v.acceptanceDate && v.acceptanceDate !== asset.acceptanceDate) patch.acceptanceDate = v.acceptanceDate;
  }
  if (clear.length > 0) patch.clear = clear;
  return patch;
}

const STATUS_HINT: Partial<Record<AssetStatus, string>> = {
  lost: "Máy rời sổ từ hôm nay: ngừng khấu hao, không còn tính vào tài sản của trường.",
  retired: "Thanh lý: máy rời trường, rời hợp đồng và ngừng khấu hao từ hôm nay.",
};

export function AssetEditDialog({ asset, canEditCost, onClose, open }: { asset: AmsAsset; canEditCost: boolean; onClose: () => void; open: boolean }) {
  return open ? <AssetEditForm asset={asset} canEditCost={canEditCost} key={asset.id} onClose={onClose} /> : null;
}

function AssetEditForm({ asset, canEditCost, onClose }: { asset: AmsAsset; canEditCost: boolean; onClose: () => void }) {
  const update = useAmsUpdateAssetMutation();
  const [model, setModel] = useState(asset.model);
  const [serial, setSerial] = useState(asset.serial ?? "");
  const [status, setStatus] = useState<AssetStatus>(asset.status);
  const [warrantyUntil, setWarrantyUntil] = useState(asset.warrantyUntil ?? "");
  const [note, setNote] = useState(asset.note ?? "");
  const [holder, setHolder] = useState<AmsHolder | null>(asset.ownerUserName ? { id: asset.ownerUserId, name: asset.ownerUserName } : null);
  const [cost, setCost] = useState(asset.cost != null ? String(asset.cost) : "");
  const [months, setMonths] = useState(asset.depreciationMonths != null ? String(asset.depreciationMonths) : "");
  const [purchaseDate, setPurchaseDate] = useState(asset.purchaseDate ?? "");
  const [acceptanceDate, setAcceptanceDate] = useState(asset.acceptanceDate ?? "");

  const costValue = parseVnd(cost);
  const monthsValue = parseCount(months, 1, 240);
  const invalid = !model.trim() || Number.isNaN(costValue) || Number.isNaN(monthsValue);

  const submit = () => {
    const patch = assetPatch(
      asset,
      { model, serial, status, warrantyUntil, note, holder, cost: costValue, months: monthsValue, purchaseDate, acceptanceDate },
      canEditCost,
    );
    if (Object.keys(patch).length === 0) return onClose();
    update.mutate({ id: asset.id, patch }, { onSuccess: onClose });
  };

  return (
    <AmsFormDialog
      description="Vị trí của máy chỉ đổi qua phiếu bàn giao, điều chuyển, thu hồi."
      loading={update.isPending}
      onClose={onClose}
      onSubmit={submit}
      open
      submitDisabled={invalid}
      title={`Sửa ${asset.code}`}
    >
      <ErgTextField error={!model.trim()} label="Model" onChange={(e) => setModel(e.target.value)} value={model} />
      <ErgTextField label="Số serial" onChange={(e) => setSerial(e.target.value)} value={serial} />
      <ErgSelect
        helperText={status !== asset.status ? STATUS_HINT[status] : undefined}
        label="Trạng thái"
        onChange={(e) => setStatus(e.target.value as AssetStatus)}
        options={statusChoices(asset).map((s) => ({ value: s, label: assetStatusLabel(s) }))}
        value={status}
      />
      {asset.status !== "lent" ? <StaffPicker label="Người giữ máy" onChange={setHolder} value={holder} /> : null}
      <AmsDateField label="Bảo hành đến" onChange={setWarrantyUntil} value={warrantyUntil} />
      {canEditCost ? (
        <>
          <AmsMoneyField helperText="Giá mua một máy, đồng" label="Nguyên giá" onChange={setCost} value={cost} />
          <ErgTextField
            error={Number.isNaN(monthsValue)}
            helperText="Từ 1 đến 240 tháng. Để trống thì theo loại thiết bị"
            label="Số tháng khấu hao"
            onChange={(e) => setMonths(e.target.value)}
            slotProps={{ htmlInput: { inputMode: "numeric" } }}
            value={months}
          />
          <AmsDateField label="Ngày mua" onChange={setPurchaseDate} value={purchaseDate} />
          <AmsDateField label="Ngày nghiệm thu (bắt đầu khấu hao từ tháng sau)" onChange={setAcceptanceDate} value={acceptanceDate} />
        </>
      ) : null}
      <ErgTextField label="Ghi chú" minRows={2} multiline onChange={(e) => setNote(e.target.value)} value={note} />
    </AmsFormDialog>
  );
}
