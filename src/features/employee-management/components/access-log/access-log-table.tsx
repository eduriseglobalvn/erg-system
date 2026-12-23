import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { AppleAvatar } from "@/features/employee-management/components/apple-ui-tokens";
import {
  ACCESS_RESULT_LABEL,
  accessResult,
  describeDevice,
  describeReason,
  describeSecurityEvent,
  formatIpAddress,
} from "@/features/employee-management/lib/access-log-display";
import type { SecurityFeedItem } from "@/features/employee-management/types/employee-management";
import { formatDateTimeVi } from "@/domain/formatters/format-date";

const RESULT_TONE = { failed: "error", revoked: "neutral", success: "success", warning: "warning" } as const;

export function AccessLogTable({ rows }: { rows: SecurityFeedItem[] }) {
  return (
    <ErgTable aria-label="Nhật ký truy cập" sx={{ "& .MuiTableCell-head": { whiteSpace: "nowrap" } }}>
      <TableHead>
        <TableRow>
          <TableCell>Thời gian</TableCell>
          <TableCell>Tài khoản</TableCell>
          <TableCell>Sự kiện</TableCell>
          <TableCell>Thiết bị</TableCell>
          <TableCell>Địa chỉ IP</TableCell>
          <TableCell>Kết quả</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((event) => {
          const result = accessResult(event);
          const reason = describeReason(event.reason);
          return (
            <TableRow hover key={`${event.sourceType}:${event.id}`}>
              <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTimeVi(event.occurredAt)}</TableCell>
              <TableCell sx={{ maxWidth: 260 }}>
                <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, minWidth: 0 }}>
                  <AppleAvatar name={event.userName || event.userId} size={28} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontWeight: "fontWeightMedium" }} variant="body2">
                      {event.userName || "Không xác định"}
                    </Typography>
                    <Typography color="text.secondary" noWrap variant="caption">{event.userEmail || "—"}</Typography>
                  </Box>
                </Box>
              </TableCell>
              <TableCell>
                <Typography variant="body2">{describeSecurityEvent(event)}</Typography>
                {reason ? <Typography color="text.secondary" component="div" variant="caption">{reason}</Typography> : null}
              </TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>{describeDevice(event)}</TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>{formatIpAddress(event.ipAddress)}</TableCell>
              <TableCell>
                {result === "unknown" ? null : <ErgStatusChip label={ACCESS_RESULT_LABEL[result]} tone={RESULT_TONE[result]} />}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </ErgTable>
  );
}
