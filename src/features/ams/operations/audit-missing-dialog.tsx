import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton, ErgDataTableShell, ErgDialog, ErgTable } from "@/components/erg-mui";
import { useAmsAuditMissing, useAmsMarkAuditLostMutation } from "@/features/ams/api/ams-query";
import type { AmsAuditRound } from "@/features/ams/api/ams-types";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";

/**
 * The machines a round has not scanned. While the round runs it is the list still to check; once it is done they are
 * the missing ones and can be written off as lost here.
 */
export function AuditMissingDialog({ onClose, round }: { onClose: () => void; round: AmsAuditRound }) {
  const query = useAmsAuditMissing(round.id);
  const markLost = useAmsMarkAuditLostMutation();
  const { canManageAssets } = useAmsAccess();
  const done = round.status === "done";
  const canWriteOff = done && canManageAssets;
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));

  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Đóng</ErgButton>
          {canWriteOff ? (
            <ErgButton
              color="error"
              disabled={picked.length === 0}
              loading={markLost.isPending}
              onClick={() => markLost.mutate({ roundId: round.id, assetIds: picked }, { onSuccess: () => setPicked([]) })}
              variant="contained"
            >
              Ghi mất {picked.length > 0 ? `${picked.length} máy` : ""}
            </ErgButton>
          ) : null}
        </>
      }
      description={
        done
          ? "Máy có trong sổ của trường nhưng đợt kiểm kê không quét thấy. Ghi mất thì máy rời sổ, ngừng khấu hao từ hôm nay."
          : "Máy có trong sổ của trường mà đợt này chưa quét. Kết thúc đợt thì các máy còn lại tính là thiếu."
      }
      maxWidth="md"
      onClose={onClose}
      open
      title={`${done ? "Máy thiếu" : "Máy chưa quét"} · ${round.schoolName}`}
    >
      <AmsQueryState empty={{ title: done ? "Không thiếu máy nào" : "Đã quét hết", description: "Mọi máy trong sổ của trường đều đã được quét." }} query={query}>
        {(rows) => (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            <Typography color="text.secondary" variant="body2">{rows.length} thiết bị</Typography>
            <ErgDataTableShell scrollLabel="Máy chưa quét">
              <ErgTable size="small">
                <TableHead>
                  <TableRow>
                    {canWriteOff ? <TableCell padding="checkbox" /> : null}
                    <TableCell>Mã tài sản</TableCell>
                    <TableCell>Loại, model</TableCell>
                    <TableCell>Serial</TableCell>
                    <TableCell>Vị trí trong sổ</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((m) => (
                    <TableRow key={m.assetId}>
                      {canWriteOff ? (
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={picked.includes(m.assetId)}
                            onChange={() => toggle(m.assetId)}
                            slotProps={{ input: { "aria-label": `Chọn ${m.code}` } }}
                          />
                        </TableCell>
                      ) : null}
                      <TableCell sx={{ fontFamily: "monospace" }}>{m.code}</TableCell>
                      <TableCell>{[m.categoryName, m.model].filter(Boolean).join(" · ") || "—"}</TableCell>
                      <TableCell>{m.serial ?? "—"}</TableCell>
                      <TableCell>{m.roomName ? `${m.roomName}${m.seatNo ? ` · Máy ${m.seatNo}` : ""}` : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </ErgTable>
            </ErgDataTableShell>
          </Box>
        )}
      </AmsQueryState>
    </ErgDialog>
  );
}
