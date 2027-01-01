import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useLayoutEffect, useRef } from "react";

import { ErgTable } from "@/components/erg-mui/erg-table";
import { Meta } from "@/features/iam/components/shared/access-parts";
import { formatCount } from "@/features/iam/lib/access-text";
import type { AccessOverview } from "@/features/iam/types/iam-types";
import { formatDateVi } from "@/domain/formatters/format-date";
import { ergAlpha } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** People per role: solid bars, the number printed beside each. */
export function HolderBars({ holders }: { holders: AccessOverview["holders"] }) {
  const max = Math.max(1, ...holders.map((item) => item.count));
  if (!holders.length) return <Box sx={{ p: 2 }}><Meta>Chưa ai giữ vai trò nào.</Meta></Box>;
  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, px: 2, py: 1.5 }}>
      {[...holders].sort((a, b) => b.count - a.count).map((item) => (
        <Box component="li" key={item.roleId} sx={{ alignItems: "center", display: "flex", gap: 1.25, py: 0.5 }} title={`${item.label}: ${formatCount(item.count)} người`}>
          <Typography sx={{ flex: "0 0 40%", maxWidth: 176 }} variant="body2">{item.label}</Typography>
          <Box aria-hidden sx={{ flex: 1 }}>
            {item.count > 0 ? <Box sx={{ bgcolor: "primary.main", borderRadius: "0 4px 4px 0", height: 14, minWidth: 4, width: `${(item.count / max) * 100}%` }} /> : null}
          </Box>
          <Typography sx={{ fontVariantNumeric: "tabular-nums", minWidth: 32, textAlign: "right" }} variant="subtitle2">{formatCount(item.count)}</Typography>
        </Box>
      ))}
    </Box>
  );
}

const BAR_AREA = 170;

/** Logged actions per day (columns) with the refused ones as a row of numbers below: two scales, so never two sets of bars. */
export function ActivityColumns({ activity }: { activity: AccessOverview["activity"] }) {
  const max = Math.max(1, ...activity.map((day) => day.actions));
  const worst = activity.reduce<AccessOverview["activity"][number] | undefined>((top, day) => (day.denied > (top?.denied ?? 0) ? day : top), undefined);
  const dayText = (date: string) => formatDateVi(date).slice(0, 5);
  const scroller = useRef<HTMLDivElement>(null);
  // On a narrow screen the columns scroll sideways: start at today, the end that matters.
  useLayoutEffect(() => { const box = scroller.current; if (box) box.scrollLeft = box.scrollWidth; }, [activity.length]);
  if (!activity.length) return <Box sx={{ p: 2 }}><Meta>Chưa có thao tác nào trong 14 ngày qua.</Meta></Box>;
  return (
    <Box sx={{ p: 2 }}>
      <Box aria-label="Thao tác theo ngày" ref={scroller} role="group" sx={{ overflowX: "auto" }} tabIndex={0}>
        <Box sx={{ display: "grid", gap: 0.5, gridTemplateColumns: `repeat(${activity.length}, minmax(36px, 1fr))` }}>
          {activity.map((day) => (
            <Box key={day.date} sx={{ minWidth: 0, textAlign: "center" }} title={`${formatDateVi(day.date)}: ${formatCount(day.actions)} thao tác, ${formatCount(day.denied)} lần bị từ chối`}>
              <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexDirection: "column", height: BAR_AREA + 36, justifyContent: "flex-end", mx: -0.25 }}>
                <Meta>{formatCount(day.actions)}</Meta>
                <Box sx={{ bgcolor: "primary.main", borderRadius: "4px 4px 0 0", height: (day.actions / max) * BAR_AREA, maxWidth: 38, mt: 0.375, width: "calc(100% - 8px)" }} />
              </Box>
              <Box sx={{ borderBottom: 1, borderColor: "divider", mx: -0.25, py: 0.75 }}><Meta>{dayText(day.date)}</Meta></Box>
              <Typography sx={{ color: day.denied ? t.color.brandRedHover : "text.secondary", pt: 1 }} variant="subtitle2">{formatCount(day.denied)}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
      <Box sx={{ mt: 0.75 }}><Meta>Hàng dưới: số lần bị từ chối mỗi ngày.{worst ? ` Nhiều nhất là ngày ${dayText(worst.date)}, ${formatCount(worst.denied)} lần.` : ""}</Meta></Box>
    </Box>
  );
}

/** Share of a product's switches a role has on: one hue, darker = more. The numbers are always printed. */
function MatrixCell({ enabled, total }: { enabled: number; total: number }) {
  if (!enabled || !total) return <Box component="span" sx={{ color: "text.secondary" }}>–</Box>;
  const share = enabled / total;
  const solid = share > 0.7;
  return (
    <Box sx={{ bgcolor: solid ? "primary.main" : ergAlpha(t.color.primary, Number((0.08 + 0.5 * share).toFixed(2))), borderRadius: `${t.radius.sm}px`, color: solid ? "primary.contrastText" : "text.primary", fontWeight: "fontWeightBold", px: 0.75, py: 0.75 }}>
      {enabled}/{total}
    </Box>
  );
}

export function RoleMatrix({ matrix, onOpenRole }: { matrix: AccessOverview["matrix"]; onOpenRole: (roleId: string) => void }) {
  return (
    <TableContainer>
      <ErgTable aria-label="Số việc đang bật theo sản phẩm" stickyHeader={false}>
        <TableHead>
          <TableRow><TableCell>Vai trò</TableCell>{matrix.products.map((product) => <TableCell align="center" key={product.code} sx={{ px: 0.75 }}>{product.label}</TableCell>)}</TableRow>
        </TableHead>
        <TableBody>
          {matrix.roles.map((role) => (
            <TableRow key={role.roleId} onClick={() => onOpenRole(role.roleId)} sx={{ cursor: "pointer" }}>
              <TableCell component="th" scope="row" sx={{ fontWeight: "fontWeightMedium", py: 1 }}>{role.label}</TableCell>
              {role.cells.map((cell, index) => <TableCell align="center" key={matrix.products[index]?.code ?? index} sx={{ px: 0.75, py: 0.625 }}><MatrixCell {...cell} /></TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </ErgTable>
    </TableContainer>
  );
}
