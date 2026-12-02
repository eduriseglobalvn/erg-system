import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsSheetLinks } from "@/features/ams/api/ams-query";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";

const openLink = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
const NO_API = "Có khi nối backend";

// No sync/export endpoints exist yet, so these stay disabled.
function Disabled({ children }: { children: string }) {
  return (
    <Tooltip title={NO_API}>
      <span><ErgButton disabled variant="outlined">{children}</ErgButton></span>
    </Tooltip>
  );
}

export function SheetsView() {
  const query = useAmsSheetLinks();
  const first = query.data?.[0];
  return (
    <AmsPageFrame
      actions={first ? <ErgButton onClick={() => openLink(first.url)} variant="contained">Mở Google Sheet</ErgButton> : undefined}
      crumb="Hệ thống"
      description="Hệ thống là sổ gốc. Google Sheet là bản sao để xem, lọc và chia sẻ"
      title="Google Sheets & xuất file"
    >
      <AmsQueryState empty={{ title: "Chưa kết nối Google Sheet nào" }} query={query}>
        {(links) => (
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))" }}>
            {links.map((l) => (
              <AmsCard
                action={l.lastStatus ? <ErgStatusChip label={l.lastStatus === "ok" ? "Thành công" : "Lỗi"} tone={l.lastStatus === "ok" ? "success" : "error"} /> : undefined}
                key={l.id}
                subtitle={l.tabs.join(" · ")}
                title={<span title={l.title}>{l.title}</span>}
              >
                <AmsKeyValue label="Lịch tự chạy" value={l.schedule} />
                <AmsKeyValue label="Lần ghi gần nhất" value={formatDateTimeVi(l.lastRunAt) || "—"} />
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
                  <ErgButton onClick={() => openLink(l.url)} variant="outlined">Mở</ErgButton>
                  <Disabled>Ghi ngay</Disabled>
                </Box>
              </AmsCard>
            ))}
          </Box>
        )}
      </AmsQueryState>
      <Box sx={{ mt: 2 }}>
        <AmsCard subtitle="Không cần Google, tải về máy" title="Xuất file ngay">
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            <Disabled>Sổ tài sản (.xlsx)</Disabled>
            <Disabled>Bảng khấu hao (.xlsx)</Disabled>
            <Disabled>Dữ liệu thô (.csv)</Disabled>
          </Box>
          <Typography color="text.secondary" sx={{ mt: 1.5 }} variant="caption">Mọi lần xuất có cột giá đều ghi nhật ký.</Typography>
        </AmsCard>
      </Box>
    </AmsPageFrame>
  );
}
