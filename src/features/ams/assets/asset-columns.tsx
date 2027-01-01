import Checkbox from "@mui/material/Checkbox";
import Typography from "@mui/material/Typography";
import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";

import { ErgStatusChip } from "@/components/erg-mui";
import type { AmsAsset } from "@/features/ams/api/ams-types";
import { assetStatusLabel, assetStatusTone, formatVnd, ownershipLabel } from "@/features/ams/utils/ams-format";
import { formatDateVi } from "@/domain/formatters/format-date";

const cell = { minWidth: 0 } as const;

function Text({ children, meta }: { children: string; meta?: boolean }) {
  return (
    <Typography color={meta ? "text.secondary" : undefined} noWrap sx={cell} title={children} variant={meta ? "caption" : "body2"}>
      {children}
    </Typography>
  );
}

const dash = (v: string | null | undefined) => (v ? v : "—");

/** Nguyên giá / Còn lại columns exist only when `canSeeCost`; the tick boxes serve bulk edit only. */
export function assetColumns(canSeeCost: boolean, canSelect = true): ColumnDef<AmsAsset>[] {
  const cols: ColumnDef<AmsAsset>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox checked={table.getIsAllPageRowsSelected()} slotProps={{ input: { "aria-label": "Chọn tất cả" } }} onChange={table.getToggleAllPageRowsSelectedHandler()} size="small" />
      ),
      cell: ({ row }) => (
        <Checkbox checked={row.getIsSelected()} slotProps={{ input: { "aria-label": `Chọn ${row.original.code}` } }} onChange={row.getToggleSelectedHandler()} size="small" />
      ),
    },
    {
      id: "code",
      header: "Mã tài sản",
      cell: ({ row }) => (
        <Link params={{ assetId: row.original.id }} style={{ whiteSpace: "nowrap" }} to="/ams/assets/$assetId">
          {row.original.code}
        </Link>
      ),
    },
    {
      id: "name",
      header: "Tên, model",
      cell: ({ row }) => (
        <>
          <Text>{row.original.categoryName}</Text>
          <Text meta>{row.original.model}</Text>
        </>
      ),
    },
    { id: "serial", header: "Serial", cell: ({ row }) => <Text>{dash(row.original.serial)}</Text> },
    {
      id: "location",
      header: "Vị trí hiện tại",
      cell: ({ row }) => {
        const a = row.original;
        return (
          <>
            <Text>{a.schoolName ?? "Kho trung tâm"}</Text>
            <Text meta>{[a.roomName, a.seatNo != null ? `Máy ${a.seatNo}` : null].filter(Boolean).join(" · ") || "—"}</Text>
          </>
        );
      },
    },
    { id: "ownership", header: "Hình thức", cell: ({ row }) => <Text>{ownershipLabel(row.original.ownership)}</Text> },
    {
      id: "status",
      header: "Trạng thái",
      cell: ({ row }) => <ErgStatusChip label={assetStatusLabel(row.original.status)} tone={assetStatusTone(row.original.status)} />,
    },
  ];
  if (canSeeCost) {
    cols.push(
      { id: "cost", header: "Nguyên giá", cell: ({ row }) => <Text>{formatVnd(row.original.cost)}</Text> },
      { id: "bookValue", header: "Còn lại", cell: ({ row }) => <Text>{formatVnd(row.original.bookValue)}</Text> },
    );
  }
  if (!canSelect) cols.shift();
  cols.push({ id: "warranty", header: "Bảo hành đến", cell: ({ row }) => <Text>{dash(formatDateVi(row.original.warrantyUntil))}</Text> });
  return cols;
}
