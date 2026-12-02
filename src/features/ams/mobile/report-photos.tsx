import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

import { resizeImage } from "@/features/ams/mobile/resize-image";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;
const tileSx = { alignItems: "center", border: "1px solid", borderColor: "divider", borderRadius: `${radius.control}px`, display: "flex", height: 76, justifyContent: "center", width: 76 } as const;

export interface ReportPhoto {
  blob: Blob;
  url: string;
}

/** Photo picker: each pick is shrunk to <= 500 KB in the browser. Upload itself is not wired yet (only the count is sent). */
export function ReportPhotos({ photos, onChange }: { photos: ReportPhoto[]; onChange: (next: ReportPhoto[]) => void }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const blob = await resizeImage(file);
      onChange([...photos, { blob, url: URL.createObjectURL(blob) }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {photos.map((p, i) => (
          <Box alt={`Ảnh ${i + 1}`} component="img" key={p.url} src={p.url} sx={{ ...tileSx, objectFit: "cover" }} />
        ))}
        <ButtonBase aria-label="Chụp thêm ảnh" component="label" disabled={busy} sx={{ ...tileSx, borderStyle: "dashed" }}>
          <AddRoundedIcon />
          <input accept="image/*" capture="environment" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} type="file" />
        </ButtonBase>
      </Box>
      <Typography color="text.secondary" variant="caption">
        {photos.length ? `${photos.length} ảnh, ` : ""}ảnh tự nén còn tối đa 500 KB trước khi gửi.
      </Typography>
    </Box>
  );
}
