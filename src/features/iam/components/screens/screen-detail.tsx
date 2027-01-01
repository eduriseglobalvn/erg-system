import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgTable } from "@/components/erg-mui/erg-table";
import { AccessCard, AccessChip, ChipRow, Meta, RoleChip } from "@/features/iam/components/shared/access-parts";
import { kindOfRoleLabel } from "@/features/iam/lib/access-text";
import type { CatalogIndex } from "@/features/iam/lib/role-draft";
import { requirementText } from "@/features/iam/lib/screen-reach";
import type { AccessScreen, RoleSummary, ScreenButton, ScreenWidget } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

function Fact({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Box sx={{ borderTop: `1px solid ${t.color.divider}`, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: { xs: 0.5, sm: 2 }, px: 2, py: 1.25, "&:first-of-type": { borderTop: 0 } }}>
      <Typography sx={{ flex: { sm: "0 0 220px" }, fontWeight: "fontWeightMedium" }} variant="body2">{label}</Typography>
      <Box sx={{ minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

/** Who opens a screen, and who may use each button and chart on it. */
export function ScreenDetail({ index, roles, screen }: { index: CatalogIndex; roles?: RoleSummary[]; screen: AccessScreen }) {
  const chips = (labels: string[]) => (labels.length ? <ChipRow>{labels.map((label) => <RoleChip key={label} kind={kindOfRoleLabel(label, roles)} label={label} />)}</ChipRow> : <Meta>Chưa vai trò nào</Meta>);
  return (
    <Box sx={{ display: "grid", gap: 1.75, minWidth: 0 }}>
      <Box>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Typography component="h2" variant="h4">{screen.label}</Typography>
          <AccessChip tone="outline">{screen.portalLabel} · {screen.group}</AccessChip>
        </Box>
        <Typography sx={{ color: "text.secondary", mt: 0.5 }} variant="body2">Đường dẫn {screen.path}. Danh sách này do máy chủ cung cấp; đổi vai trò là đổi ngay ở đây.</Typography>
      </Box>
      <AccessCard note={`cần việc ${requirementText(screen.requires, index)}`} title="Mở màn hình">
        <Fact label="Ai mở được">{chips(screen.roles)}</Fact>
        <Fact label="Phạm vi dữ liệu thấy được"><Typography variant="body2">Theo phạm vi của lượt cấp: ai được cấp ở nơi nào thì thấy dữ liệu của nơi đó.</Typography></Fact>
      </AccessCard>
      <ItemsCard chips={chips} empty="Màn hình này không có nút nào cần việc riêng." index={index} items={screen.buttons} note="mỗi nút một việc riêng" title="Nút và thao tác trong màn hình" what="Nút" />
      {screen.widgets.length ? <ItemsCard chips={chips} empty="" index={index} items={screen.widgets} note="mỗi ô một việc riêng" title="Biểu đồ và ô số" what="Biểu đồ, ô số" /> : null}
      <Meta>Muốn cho thêm người bấm được một nút: mở vai trò của họ ở thẻ «Vai trò» và bật việc tương ứng, hoặc cấp thêm một vai trò có việc đó.</Meta>
    </Box>
  );
}

function ItemsCard({ chips, empty, index, items, note, title, what }: { chips: (labels: string[]) => ReactNode; empty: string; index: CatalogIndex; items: Array<ScreenButton | ScreenWidget>; note: string; title: string; what: string }) {
  return (
    <AccessCard note={note} title={title}>
      {items.length ? (
        <TableContainer>
          <ErgTable aria-label={title} stickyHeader={false} sx={{ minWidth: 560 }}>
            <TableHead><TableRow><TableCell>{what}</TableCell><TableCell>Cần việc</TableCell><TableCell>Ai dùng được</TableCell></TableRow></TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.code}>
                  <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{item.label}</TableCell>
                  <TableCell>
                    <ChipRow>
                      <Typography variant="body2">{[item.permission, ...("also" in item ? item.also : [])].map(index.permissionLabel).join(" và ")}</Typography>
                      {"dataClass" in item && item.dataClass === "MONEY" ? <AccessChip tone="warning">Tiền</AccessChip> : null}
                      {"dataClass" in item && item.dataClass === "PERSONAL" ? <AccessChip tone="neutral">Thông tin cá nhân</AccessChip> : null}
                    </ChipRow>
                  </TableCell>
                  <TableCell>{chips(item.roles)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </ErgTable>
        </TableContainer>
      ) : <Box sx={{ p: 2 }}><Meta>{empty}</Meta></Box>}
    </AccessCard>
  );
}
