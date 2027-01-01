import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";

import { ErgButton, ErgDataTableShell, ErgStatusChip, ErgTable, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsContracts } from "@/features/ams/api/ams-query";
import type { AmsContract } from "@/features/ams/api/ams-types";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { ContractDialog } from "@/features/ams/schools/contract-dialog";
import { CONTRACT_KIND, CONTRACT_STATUS, TruncatedName, dateOrDash } from "@/features/ams/schools/schools-common";
import { formatVnd } from "@/features/ams/utils/ams-format";

type Filter = "all" | AmsContract["kind"];

const valueText = (c: AmsContract) => (c.monthlyFee != null ? `${formatVnd(c.monthlyFee)}/tháng` : "—");

export function ContractList() {
  const query = useAmsContracts();
  const { canSeeCost, canEditCost, canManageContracts, canDeleteContracts } = useAmsAccess();
  const [filter, setFilter] = useState<Filter>("all");
  /** undefined: closed; null: new contract. */
  const [editing, setEditing] = useState<AmsContract | null | undefined>(undefined);
  return (
    <AmsPageFrame
      actions={canManageContracts ? <ErgButton onClick={() => setEditing(null)} variant="contained">Thêm hợp đồng</ErgButton> : undefined}
      crumb="Trường học"
      description="Mỗi thiết bị ở ngoài kho đều thuộc một hợp đồng. Hợp đồng quyết định ai sở hữu, có thu tiền không, hết hạn thì làm gì"
      title="Hợp đồng"
    >
      {editing !== undefined ? (
        <ContractDialog canDelete={canDeleteContracts} canEditCost={canEditCost} contract={editing} key={editing?.id ?? "new"} onClose={() => setEditing(undefined)} />
      ) : null}
      <AmsQueryState empty={{ title: "Chưa có hợp đồng nào", description: "Bấm Thêm hợp đồng để tạo hợp đồng đầu tiên với một trường." }} query={query}>
        {(contracts) => {
          const count = (f: Filter) => (f === "all" ? contracts.length : contracts.filter((c) => c.kind === f).length);
          const rows = filter === "all" ? contracts : contracts.filter((c) => c.kind === filter);
          return (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Tabs onChange={(_, v: Filter) => setFilter(v)} scrollButtons={false} sx={ergChipTabsSx} value={filter} variant="scrollable">
                <Tab label={`Tất cả ${count("all")}`} value="all" />
                {(Object.keys(CONTRACT_KIND) as AmsContract["kind"][]).map((k) => (
                  <Tab key={k} label={`${CONTRACT_KIND[k]} ${count(k)}`} value={k} />
                ))}
              </Tabs>
              <ErgDataTableShell>
                <ErgTable>
                  <TableHead>
                    <TableRow>
                      <TableCell>Số hợp đồng</TableCell>
                      <TableCell>Đối tác</TableCell>
                      <TableCell>Hình thức</TableCell>
                      <TableCell>Thời hạn</TableCell>
                      <TableCell align="right">Thiết bị</TableCell>
                      {canSeeCost ? <TableCell align="right">Nguyên giá thiết bị</TableCell> : null}
                      {canSeeCost ? <TableCell align="right">Phí thu</TableCell> : null}
                      <TableCell>Trạng thái</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((c) => (
                      <TableRow hover={canManageContracts} key={c.id} onClick={canManageContracts ? () => setEditing(c) : undefined} sx={canManageContracts ? { cursor: "pointer" } : undefined}>
                        <TableCell sx={{ fontFamily: "monospace" }}>{c.code}</TableCell>
                        <TableCell sx={{ maxWidth: 240 }}><TruncatedName name={c.schoolName} variant="body2" /></TableCell>
                        <TableCell><ErgStatusChip label={CONTRACT_KIND[c.kind]} tone="info" /></TableCell>
                        <TableCell>{dateOrDash(c.startDate)} → {dateOrDash(c.endDate)}</TableCell>
                        <TableCell align="right">{c.assetCount}</TableCell>
                        {canSeeCost ? <TableCell align="right">{formatVnd(c.assetCost)}</TableCell> : null}
                        {canSeeCost ? <TableCell align="right">{valueText(c)}</TableCell> : null}
                        <TableCell><ErgStatusChip label={CONTRACT_STATUS[c.status].label} tone={CONTRACT_STATUS[c.status].tone} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </ErgTable>
              </ErgDataTableShell>
            </Box>
          );
        }}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
