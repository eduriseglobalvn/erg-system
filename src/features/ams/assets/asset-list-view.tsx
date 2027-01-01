import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { flexRender, getCoreRowModel, useReactTable, type RowSelectionState } from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";

import { ErgButton, ErgDataTableShell, ErgTable, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsAssets } from "@/features/ams/api/ams-query";
import type { AssetListFilter, AssetStatus } from "@/features/ams/api/ams-types";
import { assetColumns } from "@/features/ams/assets/asset-columns";
import { AssetFilters } from "@/features/ams/assets/asset-filters";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { assetStatusLabel, formatVnd } from "@/features/ams/utils/ams-format";

const STATUS_TABS: AssetStatus[] = ["deployed", "in_stock", "lent", "in_repair", "lost", "retired"];

/** Excel import/export need the backend; shown disabled so the layout matches the design. */
export function AssetListActions() {
  const navigate = useNavigate();
  const { canExportAssets, canManageLots } = useAmsAccess();
  return (
    <>
      {canManageLots ? <Tooltip title="Có khi nối backend"><span><ErgButton disabled variant="outlined">Nhập từ Excel</ErgButton></span></Tooltip> : null}
      {canExportAssets ? <Tooltip title="Có khi nối backend"><span><ErgButton disabled variant="outlined">Xuất Excel</ErgButton></span></Tooltip> : null}
      {canManageLots ? <ErgButton onClick={() => void navigate({ to: "/ams/lots/new" })} variant="contained">Thêm tài sản</ErgButton> : null}
    </>
  );
}

export function AssetListView() {
  const { canSeeCost, canManageAssets } = useAmsAccess();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<AssetListFilter>({ page: 0, size: 25 });
  const [selection, setSelection] = useState<RowSelectionState>({});
  const query = useAmsAssets(filter);
  const patch = useCallback((p: Partial<AssetListFilter>) => setFilter((f) => ({ ...f, ...p, page: 0 })), []);
  const columns = useMemo(() => assetColumns(canSeeCost, canManageAssets), [canManageAssets, canSeeCost]);
  const data = useMemo(() => query.data?.items ?? [], [query.data]);
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel(), getRowId: (a) => a.id, state: { rowSelection: selection }, onRowSelectionChange: setSelection });
  const selected = Object.keys(selection).filter((id) => selection[id]);

  const bulkEdit = () => void navigate({ to: "/ams/assets/bulk-edit", search: { ids: selected.join(",") } as never });
  const toolbar = (
    <>
      <Tabs aria-label="Tình trạng" onChange={(_, v: string) => patch({ status: (v || undefined) as AssetStatus | undefined })} scrollButtons={false} sx={{ ...ergChipTabsSx, px: 2, pt: 2 }} value={filter.status ?? ""} variant="scrollable">
        <Tab label="Tất cả" value="" />
        {STATUS_TABS.map((s) => <Tab key={s} label={assetStatusLabel(s)} value={s} />)}
      </Tabs>
      <AssetFilters filter={filter} onChange={patch} />
      {selected.length > 0 ? (
        <Box sx={{ alignItems: "center", bgcolor: "action.selected", display: "flex", flexWrap: "wrap", gap: 1, px: 2, py: 1 }}>
          <Typography sx={{ flexGrow: 1 }} variant="subtitle2">Đã chọn {selected.length} tài sản</Typography>
          {canManageAssets ? <ErgButton onClick={bulkEdit} size="small" variant="outlined">Sửa hàng loạt</ErgButton> : null}
          <ErgButton onClick={() => setSelection({})} size="small" variant="text">Bỏ chọn</ErgButton>
        </Box>
      ) : null}
    </>
  );

  return (
    <ErgDataTableShell scrollLabel="Danh sách tài sản" toolbar={toolbar}>
      <AmsQueryState empty={{ title: "Chưa có tài sản phù hợp", description: "Thử đổi từ khoá hoặc bộ lọc." }} query={query}>
        {(page) => (
          <>
            <ErgTable size="small">
              <TableHead>
                {table.getHeaderGroups().map((g) => (
                  <TableRow key={g.id}>{g.headers.map((h) => <TableCell key={h.id}>{flexRender(h.column.columnDef.header, h.getContext())}</TableCell>)}</TableRow>
                ))}
              </TableHead>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow hover key={row.id} selected={row.getIsSelected()}>
                    {row.getVisibleCells().map((c) => <TableCell key={c.id} sx={{ maxWidth: 260, minWidth: 0 }}>{flexRender(c.column.columnDef.cell, c.getContext())}</TableCell>)}
                  </TableRow>
                ))}
              </TableBody>
            </ErgTable>
            {canSeeCost ? (
              <Typography color="text.secondary" sx={{ px: 2, pt: 1.5 }} variant="body2">
                Nguyên giá trang này: {formatVnd(data.reduce((s, a) => s + (a.cost ?? 0), 0))} · Còn lại: {formatVnd(data.reduce((s, a) => s + (a.bookValue ?? 0), 0))}
              </Typography>
            ) : null}
            <TablePagination
              component="div"
              count={page.total}
              labelRowsPerPage="Số dòng"
              onPageChange={(_, p) => setFilter((f) => ({ ...f, page: p }))}
              onRowsPerPageChange={(e) => setFilter((f) => ({ ...f, size: Number(e.target.value), page: 0 }))}
              page={page.page}
              rowsPerPage={page.size}
              rowsPerPageOptions={[25, 50, 100]}
            />
          </>
        )}
      </AmsQueryState>
    </ErgDataTableShell>
  );
}

