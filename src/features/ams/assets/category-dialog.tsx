import { useState } from "react";

import { ErgTextField } from "@/components/erg-mui";
import { useAmsCreateCategoryMutation, useAmsUpdateCategoryMutation } from "@/features/ams/api/ams-query";
import type { AmsCategory } from "@/features/ams/api/ams-types";
import { AmsFormDialog, parseCount } from "@/features/ams/components/ams-form";

/** Add a kind of equipment or edit its name and useful life. The code is part of every asset code, so it is fixed. */
export function CategoryDialog({ category, onClose }: { category: AmsCategory | null; onClose: () => void }) {
  const create = useAmsCreateCategoryMutation();
  const update = useAmsUpdateCategoryMutation();
  const [code, setCode] = useState(category?.code ?? "");
  const [name, setName] = useState(category?.name ?? "");
  const [months, setMonths] = useState(String(category?.depreciationMonths ?? 36));
  const monthsValue = parseCount(months, 1, 240);
  const badCode = !/^[A-Za-z0-9]{2,8}$/.test(code.trim());
  const invalid = badCode || !name.trim() || monthsValue == null || Number.isNaN(monthsValue);

  const submit = () => {
    if (category) update.mutate({ id: category.id, input: { name: name.trim(), depreciationMonths: monthsValue! } }, { onSuccess: onClose });
    else create.mutate({ code: code.trim().toUpperCase(), name: name.trim(), depreciationMonths: monthsValue! }, { onSuccess: onClose });
  };

  return (
    <AmsFormDialog
      description="Đổi số tháng khấu hao áp dụng cho các kỳ chưa chốt; kỳ đã chốt giữ nguyên số."
      loading={create.isPending || update.isPending}
      onClose={onClose}
      onSubmit={submit}
      open
      submitDisabled={invalid}
      submitLabel={category ? "Lưu" : "Thêm loại"}
      title={category ? `Sửa loại ${category.name}` : "Thêm loại thiết bị"}
    >
      <ErgTextField
        disabled={Boolean(category)}
        error={Boolean(code) && badCode}
        helperText={category ? "Mã không đổi được vì đã nằm trong mã tài sản" : `2 đến 8 chữ hoặc số, không dấu. Mã tài sản sẽ là ERG-${code.trim().toUpperCase() || "XX"}-0001`}
        label="Mã loại"
        onChange={(e) => setCode(e.target.value)}
        placeholder="IN"
        value={code}
      />
      <ErgTextField label="Tên loại" onChange={(e) => setName(e.target.value)} placeholder="Máy in" value={name} />
      <ErgTextField
        error={Number.isNaN(monthsValue)}
        helperText="Từ 1 đến 240 tháng"
        label="Số tháng khấu hao"
        onChange={(e) => setMonths(e.target.value)}
        slotProps={{ htmlInput: { inputMode: "numeric" } }}
        value={months}
      />
    </AmsFormDialog>
  );
}
