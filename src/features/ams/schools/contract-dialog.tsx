import { useRef, useState } from "react";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgConfirmDialog, ErgSelect } from "@/components/erg-mui";
import {
  useAmsAttachContractDocumentMutation,
  useAmsCreateContractMutation,
  useAmsDeleteContractMutation,
  useAmsSchools,
  useAmsUpdateContractMutation,
} from "@/features/ams/api/ams-query";
import type { AmsContract, AmsContractInput } from "@/features/ams/api/ams-types";
import { AmsDateField, AmsFormDialog, AmsMoneyField, parseVnd } from "@/features/ams/components/ams-form";
import { AmsKeyValue } from "@/features/ams/components/ams-ui";
import { CONTRACT_KIND, CONTRACT_STATUS } from "@/features/ams/schools/schools-common";
import { formatVnd } from "@/features/ams/utils/ams-format";

const KINDS = Object.keys(CONTRACT_KIND) as AmsContract["kind"][];
const STATUSES = Object.keys(CONTRACT_STATUS) as AmsContract["status"][];

interface Props {
  /** The contract to edit; null creates a new one. */
  contract: AmsContract | null;
  canEditCost: boolean;
  canDelete: boolean;
  onClose: () => void;
}

/** What to send. On an edit, an end date or fee emptied in the form goes into `clear`; leaving it out would keep it. */
export function contractInput(
  contract: AmsContract | null,
  v: { startDate: string; endDate: string; status: AmsContract["status"]; fee: number | null },
  canEditCost: boolean,
): AmsContractInput {
  const input: AmsContractInput = { startDate: v.startDate, status: v.status, ...(v.endDate ? { endDate: v.endDate } : {}) };
  const clear: NonNullable<AmsContractInput["clear"]> = [];
  if (contract?.endDate && !v.endDate) clear.push("endDate");
  if (canEditCost) {
    if (v.fee != null && v.fee !== contract?.monthlyFee) input.monthlyFee = v.fee;
    else if (v.fee == null && contract?.monthlyFee != null) clear.push("monthlyFee");
  }
  if (clear.length > 0) input.clear = clear;
  return input;
}

/** Create or edit a contract. Kind and school are fixed once created (the code and the assets hang on them). */
export function ContractDialog({ contract, canEditCost, canDelete, onClose }: Props) {
  const schools = useAmsSchools().data ?? [];
  const create = useAmsCreateContractMutation();
  const update = useAmsUpdateContractMutation();
  const remove = useAmsDeleteContractMutation();
  const attach = useAmsAttachContractDocumentMutation();
  const file = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<AmsContract["kind"]>(contract?.kind ?? "partnership");
  const [schoolId, setSchoolId] = useState(contract?.schoolId ?? "");
  const [startDate, setStartDate] = useState(contract?.startDate ?? "");
  const [endDate, setEndDate] = useState(contract?.endDate ?? "");
  const [status, setStatus] = useState<AmsContract["status"]>(contract?.status ?? "active");
  const [fee, setFee] = useState(contract?.monthlyFee != null ? String(contract.monthlyFee) : "");
  const [confirming, setConfirming] = useState(false);

  const feeValue = parseVnd(fee);
  const badDates = Boolean(startDate && endDate && endDate < startDate);
  const invalid = !schoolId || !startDate || badDates || Number.isNaN(feeValue);

  const submit = () => {
    const input = contractInput(contract, { startDate, endDate, status, fee: feeValue }, canEditCost);
    if (contract) update.mutate({ id: contract.id, input }, { onSuccess: onClose });
    else create.mutate({ ...input, kind, schoolId }, { onSuccess: onClose });
  };

  return (
    <AmsFormDialog
      extraAction={contract && canDelete ? <ErgButton color="error" onClick={() => setConfirming(true)} variant="text">Xoá</ErgButton> : undefined}
      loading={create.isPending || update.isPending}
      onClose={onClose}
      onSubmit={submit}
      open
      submitDisabled={invalid}
      submitLabel={contract ? "Lưu" : "Tạo hợp đồng"}
      title={contract ? `Hợp đồng ${contract.code}` : "Thêm hợp đồng"}
    >
      <ErgSelect disabled={Boolean(contract)} label="Hình thức" onChange={(e) => setKind(e.target.value as AmsContract["kind"])} options={KINDS.map((k) => ({ value: k, label: CONTRACT_KIND[k] }))} value={kind} />
      <ErgSelect disabled={Boolean(contract)} label="Trường" onChange={(e) => setSchoolId(e.target.value)} options={schools.map((s) => ({ value: s.id, label: s.name }))} value={schoolId} />
      <AmsDateField label="Ngày bắt đầu" onChange={setStartDate} value={startDate} />
      <AmsDateField label="Ngày kết thúc" onChange={setEndDate} value={endDate} />
      {badDates ? <Typography color="error" variant="caption">Ngày kết thúc phải sau ngày bắt đầu.</Typography> : null}
      <ErgSelect label="Trạng thái" onChange={(e) => setStatus(e.target.value as AmsContract["status"])} options={STATUSES.map((s) => ({ value: s, label: CONTRACT_STATUS[s].label }))} value={status} />
      {canEditCost ? <AmsMoneyField helperText="Tiền thu của trường mỗi tháng, đồng. Để trống nếu không thu" label="Phí hằng tháng" onChange={setFee} value={fee} /> : null}
      {contract ? (
        <>
          <AmsKeyValue label="Thiết bị theo hợp đồng" value={contract.assetCount} />
          {contract.assetCost != null ? <AmsKeyValue label="Nguyên giá thiết bị" value={formatVnd(contract.assetCost)} /> : null}
          {contract.assetBookValue != null ? <AmsKeyValue label="Giá trị còn lại" value={formatVnd(contract.assetBookValue)} /> : null}
          <AmsKeyValue
            label="Bản scan hợp đồng"
            value={contract.documentUrl ? <a href={contract.documentUrl} rel="noreferrer" target="_blank">{contract.documentName ?? "Mở tệp"}</a> : "Chưa có"}
          />
          <input accept="application/pdf,image/png,image/jpeg" hidden onChange={(e) => { const picked = e.target.files?.[0]; if (picked) attach.mutate({ id: contract.id, file: picked }, { onSuccess: onClose }); }} ref={file} type="file" />
          <ErgButton loading={attach.isPending} onClick={() => file.current?.click()} variant="outlined">Tải bản scan (PDF hoặc ảnh)</ErgButton>
        </>
      ) : null}
      {contract ? (
        <ErgConfirmDialog
          confirmLabel="Xoá hợp đồng"
          description="Chỉ xoá được hợp đồng chưa gắn thiết bị nào."
          destructive
          loading={remove.isPending}
          onCancel={() => setConfirming(false)}
          onConfirm={() => remove.mutate(contract.id, { onSuccess: onClose, onSettled: () => setConfirming(false) })}
          open={confirming}
          title={`Xoá ${contract.code}?`}
        />
      ) : null}
    </AmsFormDialog>
  );
}
