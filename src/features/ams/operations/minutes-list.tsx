import Button from "@mui/material/Button";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgDataTableShell, ErgTable } from "@/components/erg-mui";
import { useAmsMinutes } from "@/features/ams/api/ams-query";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { dateOrDash, TruncatedName } from "@/features/ams/schools/schools-common";

export function MinutesList() {
  const query = useAmsMinutes();
  return (
    <AmsPageFrame crumb="Vận hành" description="Biên bản sinh ra khi phiếu cấp phát hoặc thu hồi được ký" title="Biên bản">
      <AmsQueryState empty={{ title: "Chưa có biên bản nào" }} query={query}>
        {(minutes) => (
          <ErgDataTableShell>
            <ErgTable>
              <TableHead>
                <TableRow>
                  <TableCell>Số biên bản</TableCell>
                  <TableCell>Nội dung</TableCell>
                  <TableCell>Ngày ký</TableCell>
                  <TableCell>Người ký</TableCell>
                  <TableCell>Tệp</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {minutes.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell sx={{ fontFamily: "monospace" }}>{m.code}</TableCell>
                    <TableCell sx={{ maxWidth: 360 }}><TruncatedName name={m.title} variant="body2" /></TableCell>
                    <TableCell>{dateOrDash(m.signedAt)}</TableCell>
                    <TableCell>{m.signerName ?? "—"}</TableCell>
                    <TableCell>
                      {m.fileUrl ? (
                        <Button component="a" href={m.fileUrl} rel="noopener noreferrer" size="small" target="_blank" variant="text">Mở tệp</Button>
                      ) : (
                        <Button disabled size="small" variant="text">Chưa có tệp</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </ErgTable>
          </ErgDataTableShell>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
