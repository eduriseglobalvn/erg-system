import { useRef, useState } from "react";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgTextField } from "@/components/erg-mui";
import { useAmsMovement, useAmsSignMovementMutation } from "@/features/ams/api/ams-query";
import { AmsKeyValue, AmsQueryState } from "@/features/ams/components/ams-ui";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, useGo } from "@/features/ams/mobile/mobile-ui";
import { SignaturePad } from "@/features/ams/mobile/signature-pad";
import { amsErrorMessage } from "@/features/ams/utils/ams-errors";
import { movementKindLabel } from "@/features/ams/utils/ams-format";

export function MobileSignView({ movementId }: { movementId: string }) {
  const go = useGo();
  const query = useAmsMovement(movementId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inked, setInked] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [checked, setChecked] = useState(false);
  const sign = useAmsSignMovementMutation();
  const submit = () =>
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const signerName = [name.trim(), role.trim()].filter(Boolean).join(", ");
      sign.mutate({ id: movementId, input: { signerName, signature: blob } });
    }, "image/png");

  const canConfirm = inked && checked && name.trim().length > 0;

  return (
    <AmsQueryState query={query}>
      {(mv) => (
        <>
          <MobileTopBar backTo={`/ams/m/install/${mv.id}`} subtitle={mv.toLabel} title="Ký nhận bàn giao" />
          <MobileCard title="Trường nhận">
            <AmsKeyValue label="Phiếu" value={mv.code} />
            <AmsKeyValue label="Loại" value={movementKindLabel(mv.kind)} />
            <AmsKeyValue label="Từ" value={mv.fromLabel} />
            <AmsKeyValue label="Tổng thiết bị có tem" value={mv.assetCount} />
          </MobileCard>
          <MobileCard title="Người nhận">
            <ErgTextField label="Họ tên" onChange={(e) => setName(e.target.value)} sx={{ mb: 1.5 }} value={name} />
            <ErgTextField label="Chức vụ" onChange={(e) => setRole(e.target.value)} value={role} />
          </MobileCard>
          <MobileCard>
            <SignaturePad canvasRef={canvasRef} onInkChange={setInked} />
            <FormControlLabel
              control={<Checkbox checked={checked} onChange={(e) => setChecked(e.target.checked)} sx={{ p: 1.5 }} />}
              label="Tôi đã kiểm đủ số lượng và tình trạng như biên bản"
              sx={{ mt: 1 }}
            />
          </MobileCard>
          {sign.isSuccess ? (
            <Typography role="status" sx={{ mb: 1.5 }} variant="body2">Đã ký nhận, thiết bị đã được cập nhật theo phiếu {mv.code}.</Typography>
          ) : null}
          {sign.isError ? <Typography color="error" role="alert" sx={{ mb: 1.5 }} variant="body2">{amsErrorMessage(sign.error, "Chưa gửi được chữ ký, thử lại.")}</Typography> : null}
          <ErgButton disabled={!canConfirm || sign.isSuccess} fullWidth loading={sign.isPending} onClick={submit} sx={{ minHeight: 48, mb: 1 }} variant="contained">Xác nhận đã nhận</ErgButton>
          <ErgButton fullWidth onClick={() => go(`/ams/m/install/${mv.id}`)} sx={{ minHeight: 48 }} variant="outlined">Quay lại lắp máy</ErgButton>
        </>
      )}
    </AmsQueryState>
  );
}
