import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CameraAltRoundedIcon from "@mui/icons-material/CameraAltRounded";

import { ErgButton, ErgTextField } from "@/components/erg-mui";
import { amsApi } from "@/features/ams/api/ams-api";
import { parseLabelToken } from "@/features/ams/labels/label-token";
import { ApiClientError } from "@/lib/api-client/errors";
import { labelRoute } from "@/features/ams/mobile/label-route";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, useGo } from "@/features/ams/mobile/mobile-ui";
import { qrCameraSupported, useQrCamera } from "@/features/ams/mobile/use-qr-camera";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

export function MobileScanView() {
  const go = useGo();
  const [camera, setCamera] = useState(qrCameraSupported);
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const lastCode = useRef("");

  const lookup = async (raw: string) => {
    const code = raw.trim();
    if (!code || busy || code === lastCode.current) return;
    lastCode.current = code;
    setBusy(true);
    setMessage("");
    try {
      const token = parseLabelToken(code);
      if (token) {
        const to = labelRoute(await amsApi.lookupLabel(token), token);
        if (!to) {
          setMessage("Tem không có trong hệ thống");
          lastCode.current = "";
          return;
        }
        go(to);
      } else {
        // Asset codes like ERG-PC-0142 and tokens from before 22-character labels.
        go(`/ams/m/a/${(await amsApi.findByQr(code)).id}`);
      }
    } catch (e) {
      setMessage(e instanceof ApiClientError && e.status === 404 ? `Không tìm thấy tài sản có mã "${code}". Kiểm tra lại mã hoặc quét lại tem.` : "Không kết nối được máy chủ. Thử lại.");
      lastCode.current = "";
    } finally {
      setBusy(false);
    }
  };

  const videoRef = useQrCamera((code) => void lookup(code), camera, () => setCamera(false));

  return (
    <>
      <MobileTopBar backTo="/ams/m" title="Quét tem QR" />
      {camera ? (
        <Box sx={{ bgcolor: "common.black", borderRadius: `${radius.card}px`, mb: 1.5, overflow: "hidden", position: "relative" }}>
          <Box aria-label="Khung camera đang ngắm tem QR" component="video" muted playsInline ref={videoRef} sx={{ display: "block", height: 280, objectFit: "cover", width: "100%" }} />
          <Typography sx={{ bottom: 12, color: "common.white", left: 0, position: "absolute", right: 0, textAlign: "center" }} variant="caption">
            Đưa tem vào khung. Tự nhận, không cần bấm.
          </Typography>
        </Box>
      ) : (
        <MobileCard>
          <Typography variant="body2">Máy này chưa quét QR trực tiếp được. Nhập mã tem bằng tay hoặc chụp ảnh tem.</Typography>
        </MobileCard>
      )}
      <MobileCard title="Nhập mã bằng tay">
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            lastCode.current = "";
            void lookup(manual);
          }}
          sx={{ display: "flex", gap: 1, mt: 1 }}
        >
          <ErgTextField fullWidth label="Mã tem hoặc mã tài sản" onChange={(e) => setManual(e.target.value)} placeholder="ERG-PC-0142" value={manual} />
          <ErgButton disabled={!manual.trim()} loading={busy} sx={{ flexShrink: 0, minHeight: 44 }} type="submit" variant="contained">Mở</ErgButton>
        </Box>
        {message ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">{message}</Typography> : null}
      </MobileCard>
      {camera ? null : (
        <MobileCard>
          <ErgButton component="label" fullWidth leadingIcon={<CameraAltRoundedIcon />} sx={{ minHeight: 48 }} variant="outlined">
            Chụp ảnh tem
            <input accept="image/*" capture="environment" hidden onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} type="file" />
          </ErgButton>
          {photo ? <Typography color="text.secondary" sx={{ mt: 1 }} variant="caption">Đã lưu ảnh {photo.name}. Chưa đọc mã từ ảnh được, hãy nhập mã vào ô trên.</Typography> : null}
        </MobileCard>
      )}
    </>
  );
}
