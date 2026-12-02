import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgTextField } from "@/components/erg-mui";
import { qrCameraSupported, useQrCamera } from "@/features/ams/mobile/use-qr-camera";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

/**
 * Code entry for phone screens: live QR camera when the browser can (not Safari 15), plus a typed field that always works.
 * Typed codes can repeat; camera frames of the same code are ignored until another code is seen.
 */
export function MobileScanInput({ label, placeholder, useCamera = true, busy = false, onCode }: {
  label: string;
  placeholder?: string;
  /** Pass false for barcodes the QR-only detector cannot read (maker serials). */
  useCamera?: boolean;
  busy?: boolean;
  onCode: (code: string) => void;
}) {
  const [camera, setCamera] = useState(() => useCamera && qrCameraSupported());
  const [text, setText] = useState("");
  const last = useRef("");
  const videoRef = useQrCamera(
    (code) => {
      if (code === last.current || busy) return;
      last.current = code;
      onCode(code);
    },
    camera,
    () => setCamera(false),
  );

  return (
    <Box>
      {camera ? (
        <Box sx={{ bgcolor: "common.black", borderRadius: `${radius.card}px`, mb: 1, overflow: "hidden" }}>
          <Box aria-label="Khung camera đang ngắm tem" component="video" muted playsInline ref={videoRef} sx={{ display: "block", height: 200, objectFit: "cover", width: "100%" }} />
        </Box>
      ) : null}
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          const code = text.trim();
          if (!code) return;
          last.current = "";
          setText("");
          onCode(code);
        }}
        sx={{ display: "flex", gap: 1 }}
      >
        <ErgTextField label={label} onChange={(e) => setText(e.target.value)} placeholder={placeholder} value={text} />
        <ErgButton disabled={!text.trim()} loading={busy} sx={{ flexShrink: 0, minHeight: 44 }} type="submit" variant="outlined">Nhập</ErgButton>
      </Box>
      {camera ? null : <Typography color="text.secondary" sx={{ display: "block", mt: 0.5 }} variant="caption">Máy này chưa quét trực tiếp được, hãy gõ mã.</Typography>}
    </Box>
  );
}
