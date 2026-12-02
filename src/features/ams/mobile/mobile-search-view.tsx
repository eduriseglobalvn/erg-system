import { useDeferredValue, useState } from "react";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import QrCodeScannerRoundedIcon from "@mui/icons-material/QrCodeScannerRounded";

import { ErgSearchField, ErgStatusChip } from "@/components/erg-mui";
import { useAmsAssets } from "@/features/ams/api/ams-query";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileRow, useGo } from "@/features/ams/mobile/mobile-ui";
import { assetStatusLabel, assetStatusTone } from "@/features/ams/utils/ams-format";

export function MobileSearchView() {
  const go = useGo();
  const [text, setText] = useState("");
  const q = useDeferredValue(text.trim());
  const query = useAmsAssets({ q, size: 20 });

  return (
    <>
      <MobileTopBar
        backTo="/ams/m"
        title="Tìm tài sản"
        trailing={
          <IconButton aria-label="Quét QR" onClick={() => go("/ams/m/scan")} sx={{ height: 44, width: 44 }}>
            <QrCodeScannerRoundedIcon />
          </IconButton>
        }
      />
      <ErgSearchField
        fullWidth
        onChange={(e) => setText(e.target.value)}
        placeholder="Mã, serial, số máy, tên model"
        slotProps={{ htmlInput: { "aria-label": "Tìm tài sản" } }}
        sx={{ mb: 1.5 }}
        value={text}
      />
      <AmsQueryState empty={{ title: "Không có kết quả", description: "Thử mã tài sản, serial hoặc tên model khác." }} query={query}>
        {(page) => (
          <>
            <Typography color="text.secondary" sx={{ display: "block", mb: 1 }} variant="caption">
              {page.total} kết quả · tìm theo mã, serial, số máy, tên model
            </Typography>
            <MobileCard>
              {page.items.map((a) => (
                <MobileRow
                  key={a.id}
                  meta={[a.model, a.roomName, a.seatNo != null ? `Máy ${a.seatNo}` : null].filter(Boolean).join(" · ")}
                  mono
                  onClick={() => go(`/ams/m/a/${a.id}`)}
                  title={a.code}
                  trailing={<ErgStatusChip label={assetStatusLabel(a.status)} tone={assetStatusTone(a.status)} />}
                />
              ))}
            </MobileCard>
          </>
        )}
      </AmsQueryState>
    </>
  );
}
