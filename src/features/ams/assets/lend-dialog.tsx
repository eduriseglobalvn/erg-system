import { useState } from "react";

import { ErgTextField } from "@/components/erg-mui";
import { useAmsCreateMovementMutation } from "@/features/ams/api/ams-query";
import type { AmsAsset } from "@/features/ams/api/ams-types";
import { AmsFormDialog } from "@/features/ams/components/ams-form";
import { StaffPicker, type AmsHolder } from "@/features/ams/components/staff-picker";

/** Lends one machine from stock to a person. It becomes a slip waiting for approval; the machine moves when it is signed. */
export function LendDialog({ asset, onClose }: { asset: AmsAsset; onClose: () => void }) {
  const create = useAmsCreateMovementMutation();
  const [borrower, setBorrower] = useState<AmsHolder | null>(null);
  const [note, setNote] = useState("");

  const submit = () => {
    if (!borrower) return;
    create.mutate(
      {
        kind: "lend",
        schoolId: null,
        assetIds: [asset.id],
        note: note.trim() || undefined,
        ...(borrower.id ? { toUserId: borrower.id } : { toName: borrower.name }),
      },
      { onSuccess: onClose },
    );
  };

  return (
    <AmsFormDialog
      description="Tạo phiếu cho mượn và gửi duyệt. Máy chỉ chuyển sang Cho mượn khi phiếu được ký; thu hồi bằng phiếu Thu hồi."
      loading={create.isPending}
      onClose={onClose}
      onSubmit={submit}
      open
      submitDisabled={!borrower}
      submitLabel="Gửi duyệt"
      title={`Cho mượn ${asset.code}`}
    >
      <StaffPicker label="Người mượn" onChange={setBorrower} value={borrower} />
      <ErgTextField label="Ghi chú" minRows={2} multiline onChange={(e) => setNote(e.target.value)} value={note} />
    </AmsFormDialog>
  );
}
