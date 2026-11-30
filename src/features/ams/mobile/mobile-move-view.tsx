import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import { ErgButton, ErgTextField } from "@/components/erg-mui";
import { amsApi } from "@/features/ams/api/ams-api";
import { useAmsCreateMovementMutation, useAmsSchools } from "@/features/ams/api/ams-query";
import type { AmsAsset, AmsCreateMovementInput } from "@/features/ams/api/ams-types";
import { amsErrorMessage } from "@/features/ams/utils/ams-errors";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileChoice, monoSx, useGo } from "@/features/ams/mobile/mobile-ui";
import { MobileScanInput } from "@/features/ams/mobile/scan-input";

type Mode = "room" | "recall" | "school";

const MODES: Array<{ value: Mode; label: string }> = [
  { value: "room", label: "Đổi chỗ trong phòng" },
  { value: "recall", label: "Rút về kho" },
  { value: "school", label: "Sang trường khác" },
];

const where = (a: AmsAsset) => [a.schoolName, a.roomName, a.seatNo != null ? `Máy ${a.seatNo}` : null].filter(Boolean).join(" · ") || "Kho";

export function MobileMoveView() {
  const go = useGo();
  const schools = useAmsSchools().data ?? [];
  const create = useAmsCreateMovementMutation();
  const [mode, setMode] = useState<Mode>("recall");
  const [items, setItems] = useState<AmsAsset[]>([]);
  const [target, setTarget] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const scan = async (code: string) => {
    setBusy(true);
    setMessage("");
    try {
      const asset = await amsApi.findByQr(code);
      setItems((list) => (list.some((a) => a.id === asset.id) ? list : [...list, asset]));
    } catch {
      setMessage(`Không tìm thấy tài sản có mã "${code}".`);
    } finally {
      setBusy(false);
    }
  };

  const fromSchoolId = items[0]?.schoolId ?? null;
  const kind: AmsCreateMovementInput["kind"] = mode === "recall" ? "recall" : "transfer";
  const schoolId = mode === "school" ? target || null : fromSchoolId;
  const ready = items.length > 0 && (mode !== "school" || Boolean(target));
  const submit = () =>
    create.mutate({ kind, schoolId, assetIds: items.map((a) => a.id), note: reason.trim() || undefined }, { onSuccess: () => go("/ams/m/menu") });

  return (
    <>
      <MobileTopBar backTo="/ams/m/menu" title="Chuyển thiết bị" />
      <Box sx={{ mb: 1.5 }}><MobileChoice onChange={setMode} options={MODES} value={mode} /></Box>
      <MobileCard title={`Đã quét ${items.length} thiết bị`}>
        <MobileScanInput busy={busy} label="Mã tem thiết bị" onCode={(c) => void scan(c)} placeholder="ERG-PC-0188" />
        {message ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">{message}</Typography> : null}
        {items.map((a) => (
          <Box key={a.id} sx={{ alignItems: "center", borderTop: "1px solid", borderColor: "divider", display: "flex", gap: 1, mt: 1, pt: 1 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap sx={monoSx} variant="subtitle2">{a.code}</Typography>
              <Typography color="text.secondary" noWrap variant="caption">{where(a)}</Typography>
            </Box>
            <IconButton aria-label={`Bỏ ${a.code}`} onClick={() => setItems((l) => l.filter((x) => x.id !== a.id))} sx={{ height: 44, width: 44 }}><CloseRoundedIcon fontSize="small" /></IconButton>
          </Box>
        ))}
      </MobileCard>
      {mode === "school" ? (
        <MobileCard title="Trường nhận">
          <MobileChoice onChange={setTarget} options={schools.map((s) => ({ value: s.id, label: s.name }))} value={target} />
        </MobileCard>
      ) : null}
      <MobileCard>
        <Typography color="text.secondary" variant="caption">Từ</Typography>
        <Typography noWrap sx={{ mb: 1 }} variant="body2">{items[0] ? where(items[0]) : "Quét thiết bị để biết"}</Typography>
        <ErgTextField fullWidth label="Lý do" multiline onChange={(e) => setReason(e.target.value)} rows={2} value={reason} />
      </MobileCard>
      <Typography color="text.secondary" sx={{ mb: 1.5 }} variant="caption">
        Cần Quản lý duyệt và người của trường ký biên bản. Gửi xong, thiết bị chuyển sang trạng thái chờ chứ chưa rời sổ của trường.
      </Typography>
      <ErgButton disabled={!ready} fullWidth loading={create.isPending} onClick={submit} sx={{ minHeight: 48 }} variant="contained">
        {`Gửi duyệt ${mode === "recall" ? "thu hồi" : "điều chuyển"} ${items.length} thiết bị`}
      </ErgButton>
      {create.isError ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">{amsErrorMessage(create.error, "Không gửi được. Thử lại.")}</Typography> : null}
    </>
  );
}
