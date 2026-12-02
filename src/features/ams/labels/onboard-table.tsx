import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgDataTableShell, ErgStatusChip, ErgTable } from "@/components/erg-mui";
import type { OnboardRow } from "@/features/ams/labels/onboard-helpers";
import { formatVnd } from "@/features/ams/utils/ams-format";
import type { AmsTone } from "@/features/ams/utils/ams-format";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

export type RowCheck = "ok" | "no_serial" | "no_cost" | "duplicate";

export const CHECK: Record<RowCheck, { label: string; tone: AmsTone }> = {
  ok: { label: "Đủ", tone: "success" },
  no_serial: { label: "Thiếu serial", tone: "warning" },
  no_cost: { label: "Thiếu giá", tone: "warning" },
  duplicate: { label: "Trùng serial", tone: "error" },
};

/** Duplicate beats missing serial beats missing cost (cost is only checked when the viewer can see money). */
export function checkRow(row: OnboardRow, index: number, duplicates: Map<number, number>, checkCost: boolean): RowCheck {
  if (duplicates.has(index)) return "duplicate";
  if (!row.serial) return "no_serial";
  if (checkCost && row.cost == null) return "no_cost";
  return "ok";
}

export function OnboardTable({ rows, checks, duplicates, indices, showCost }: { rows: OnboardRow[]; checks: RowCheck[]; duplicates: Map<number, number>; indices: number[]; showCost: boolean }) {
  const mono = { fontFamily: ergEnterpriseTokens.font.mono };
  return (
    <ErgDataTableShell>
      <ErgTable>
        <TableHead>
          <TableRow>
            <TableCell>Dòng</TableCell>
            <TableCell>Model</TableCell>
            <TableCell>Serial</TableCell>
            <TableCell>Vị trí</TableCell>
            {showCost ? <TableCell align="right">Nguyên giá</TableCell> : null}
            <TableCell>Kiểm tra</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {indices.map((i) => {
            const row = rows[i];
            const check = checks[i];
            const first = duplicates.get(i);
            return (
              <TableRow key={i}>
                <TableCell>{i + 1}</TableCell>
                <TableCell sx={{ maxWidth: 240 }}><Typography noWrap title={row.model} variant="body2">{row.model || "—"}</Typography></TableCell>
                <TableCell sx={mono}>{row.serial ?? "Chưa có"}</TableCell>
                <TableCell>{row.seatNo != null ? `Máy ${row.seatNo}` : "—"}</TableCell>
                {showCost ? <TableCell align="right">{formatVnd(row.cost)}</TableCell> : null}
                <TableCell><ErgStatusChip label={check === "duplicate" && first != null ? `Trùng serial dòng ${first + 1}` : CHECK[check].label} tone={CHECK[check].tone} /></TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </ErgTable>
    </ErgDataTableShell>
  );
}
