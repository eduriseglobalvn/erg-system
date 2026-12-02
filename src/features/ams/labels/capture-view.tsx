import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useParams } from "@tanstack/react-router";

import { ErgButton, ErgDataTableShell, ErgStatusChip, ErgTable } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsCaptureSession } from "@/features/ams/api/ams-query";
import type { AmsCaptureRow, AmsCaptureSession } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import type { AmsTone } from "@/features/ams/utils/ams-format";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { font, radius } = ergEnterpriseTokens;
const mono = { fontFamily: font.mono };

const RESULT: Record<AmsCaptureRow["result"], { label: string; tone: AmsTone }> = {
  match: { label: "Khớp serial trong sổ", tone: "success" },
  filled: { label: "Điền serial còn thiếu", tone: "success" },
  no_serial: { label: "Không có serial, dùng UUID + MAC", tone: "warning" },
  mismatch: { label: "Lệch serial với sổ", tone: "warning" },
  unknown: { label: "Máy lạ, thêm hay bỏ", tone: "warning" },
  pending: { label: "Chưa chạy tệp", tone: "neutral" },
};

const dash = (v: string | number | null) => (v == null || v === "" ? "—" : v);

function CaptureBody({ session }: { session: AmsCaptureSession }) {
  const count = (...results: AmsCaptureRow["result"][]) => session.rows.filter((r) => results.includes(r.result)).length;
  const matched = count("match", "filled");
  const command = `powershell -ExecutionPolicy Bypass -File thu-ma-may.ps1 -Phien ${session.code}`;
  const backend = <Tooltip title="Có khi nối backend"><span><ErgButton disabled variant="outlined">Tải tệp thu-ma-may.ps1</ErgButton></span></Tooltip>;
  return (
    <AmsPageFrame
      actions={<Tooltip title="Có khi nối backend"><span><ErgButton disabled>{`Ghi ${matched} máy đã khớp vào sổ`}</ErgButton></span></Tooltip>}
      crumb="Tài sản / Thu mã máy"
      description="Lấy số serial và mã bo mạch của từng máy mà không phải gõ tay. Mã này nằm trong bo mạch chủ nên thay RAM, thay SSD, cài lại Windows đều không đổi"
      title={`Thu mã máy · ${session.schoolName} · ${session.roomName}`}
    >
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1fr 2fr" } }}>
        <AmsCard subtitle="Mã phiên chỉ dùng cho phòng này, hết hạn sau 24 giờ" title="Phiên thu mã" action={<ErgStatusChip label="Đang mở" tone="success" />}>
          <AmsKeyValue label="Mã phiên" value={<Box component="span" sx={mono}>{session.code}</Box>} />
          <AmsKeyValue label="Hết hạn" value={formatDateTimeVi(session.expiresAt) || "—"} />
          <Typography color="text.secondary" sx={{ my: 1 }} variant="body2">Chạy trên từng máy (USB, thư mục chia sẻ, hoặc đẩy cả phòng bằng phần mềm quản lý phòng máy):</Typography>
          <Box sx={{ ...mono, bgcolor: "action.hover", border: "1px solid", borderColor: "divider", borderRadius: `${radius.control}px`, overflowWrap: "anywhere", p: 1.5 }}>{command}</Box>
          <Typography color="text.secondary" sx={{ mt: 1.5 }} variant="body2">Tệp chỉ đọc thông tin máy, không cài gì, không sửa gì.</Typography>
          <Box sx={{ mt: 1.5 }}>{backend}</Box>
        </AmsCard>
        <AmsCard
          action={<Box sx={{ display: "flex", gap: 1 }}><ErgStatusChip label={`Khớp ${matched}`} tone="success" /><ErgStatusChip label={`Cần xem ${count("no_serial", "mismatch", "unknown")}`} tone="warning" /><ErgStatusChip label={`Chưa chạy ${count("pending")}`} tone="neutral" /></Box>}
          padded={false}
          subtitle="Tự cập nhật khi có máy mới chạy tệp"
          title="Máy đã gửi mã về"
        >
          <ErgDataTableShell>
            <ErgTable>
              <TableHead><TableRow>{["Tên máy", "Serial (BIOS)", "Mã bo mạch (UUID)", "Model", "Gán vào", "Kết quả"].map((h) => <TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>
                {session.rows.map((r, i) => (
                  <TableRow key={`${r.hostName}-${i}`}>
                    <TableCell sx={mono}>{dash(r.hostName)}</TableCell>
                    <TableCell sx={mono}>{dash(r.serial)}</TableCell>
                    <TableCell sx={mono}>{dash(r.boardUuid)}</TableCell>
                    <TableCell sx={{ maxWidth: 200 }}><Typography noWrap title={r.model ?? ""} variant="body2">{dash(r.model)}</Typography></TableCell>
                    <TableCell sx={mono}>{r.assetCode ? `${r.assetCode}${r.seatNo != null ? ` · Máy ${r.seatNo}` : ""}` : "—"}</TableCell>
                    <TableCell><ErgStatusChip label={RESULT[r.result].label} tone={RESULT[r.result].tone} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </ErgTable>
          </ErgDataTableShell>
        </AmsCard>
      </Box>
    </AmsPageFrame>
  );
}

export function CaptureView() {
  const { sessionId = "" } = useParams({ strict: false });
  const query = useAmsCaptureSession(sessionId);
  return <AmsQueryState query={query}>{(session) => <CaptureBody session={session} />}</AmsQueryState>;
}
