import { useRef, useState } from "react";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgTextField } from "@/components/erg-mui";
import { useAmsMovement } from "@/features/ams/api/ams-query";
import { AmsKeyValue, AmsQueryState } from "@/features/ams/components/ams-ui";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, useGo } from "@/features/ams/mobile/mobile-ui";
import { SignaturePad } from "@/features/ams/mobile/signature-pad";
import { movementKindLabel } from "@/features/ams/utils/ams-format";

export function MobileSignView({ movementId }: { movementId: string }) {
  const go = useGo();
  const query = useAmsMovement(movementId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inked, setInked] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [checked, setChecked] = useState(false);
  // shortcut: no minutes-signing endpoint yet, so the PNG stays in memory; upload it once the backend takes it.
  const [signature, setSignature] = useState<string | null>(null);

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
          {signature ? (
            <Typography role="status" sx={{ mb: 1.5 }} variant="body2">
              Đã ghi nhận chữ ký của {name.trim()}{role.trim() ? `, ${role.trim()}` : ""}. Chữ ký chưa gửi lên máy chủ.
            </Typography>
          ) : null}
          <ErgButton disabled={!canConfirm} fullWidth onClick={() => setSignature(canvasRef.current?.toDataURL("image/png") ?? "")} sx={{ minHeight: 48, mb: 1 }} variant="contained">Xác nhận đã nhận</ErgButton>
          <ErgButton fullWidth onClick={() => go(`/ams/m/install/${mv.id}`)} sx={{ minHeight: 48 }} variant="outlined">Quay lại lắp máy</ErgButton>
        </>
      )}
    </AmsQueryState>
  );
}
