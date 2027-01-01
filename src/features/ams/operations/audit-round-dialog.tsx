import { useState } from "react";

import { ErgSelect } from "@/components/erg-mui";
import { todayInput } from "@/domain/formatters/format-date";
import { useAmsCreateAuditRoundMutation, useAmsSchools } from "@/features/ams/api/ams-query";
import { AmsDateField, AmsFormDialog } from "@/features/ams/components/ams-form";

/** Opens a stocktaking round for one school. The list of machines to find is fixed at this moment. */
export function AuditRoundDialog({ onClose }: { onClose: () => void }) {
  const schools = useAmsSchools().data ?? [];
  const create = useAmsCreateAuditRoundMutation();
  const [schoolId, setSchoolId] = useState("");
  const [dueDate, setDueDate] = useState(todayInput());
  return (
    <AmsFormDialog
      description="Mỗi trường chỉ có một đợt đang mở. Nhân viên IT quét mã từng máy bằng điện thoại, xong thì bấm Kết thúc để biết máy nào thiếu."
      loading={create.isPending}
      onClose={onClose}
      onSubmit={() => create.mutate({ schoolId, dueDate }, { onSuccess: onClose })}
      open
      submitDisabled={!schoolId || !dueDate}
      submitLabel="Mở đợt kiểm kê"
      title="Đợt kiểm kê mới"
    >
      <ErgSelect
        helperText={schools.find((s) => s.id === schoolId) ? `${schools.find((s) => s.id === schoolId)?.assetCount} thiết bị đang ở trường` : undefined}
        label="Trường"
        onChange={(e) => setSchoolId(e.target.value)}
        options={schools.map((s) => ({ value: s.id, label: s.name }))}
        value={schoolId}
      />
      <AmsDateField label="Hạn hoàn thành" onChange={setDueDate} value={dueDate} />
    </AmsFormDialog>
  );
}
