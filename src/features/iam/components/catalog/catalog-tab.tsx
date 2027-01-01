import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { AccessFrame } from "@/features/iam/components/shared/access-frame";
import { AccessCard, AccessChip, Meta, QueryState } from "@/features/iam/components/shared/access-parts";
import { useAccessCatalog } from "@/features/iam/hooks/use-iam-queries";
import { matchesText } from "@/features/iam/lib/access-text";
import type { AccessCatalog, DataClass } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const DATA_CLASS: Record<DataClass, { label: string; tone: "neutral" | "warning" } | null> = {
  MONEY: { label: "Tiền", tone: "warning" },
  NORMAL: null,
  PERSONAL: { label: "Thông tin cá nhân", tone: "neutral" },
};

/** Keeps the switches whose name, or whose permission name, matches. */
function filterCatalog(catalog: AccessCatalog, query: string, productCode: string) {
  return catalog.products
    .filter((product) => !productCode || product.code === productCode)
    .map((product) => ({
      ...product,
      rows: product.resources.flatMap((resource) => resource.actions
        .filter((action) => matchesText(`${resource.label} ${action.label} ${action.permissions.join(" ")}`, query))
        .map((action, index) => ({ action, first: index === 0, resource }))),
    }))
    .filter((product) => product.rows.length > 0);
}

/** "Danh mục quyền": every switch there is and the permission names behind it. Read-only; the backend declares them. */
export function CatalogTab() {
  const catalog = useAccessCatalog();
  const [query, setQuery] = useState("");
  const [product, setProduct] = useState("");
  const products = catalog.data ? filterCatalog(catalog.data, query, product) : [];
  return (
    <AccessFrame>
      {!catalog.data ? <QueryState query={catalog} title="Không tải được danh mục quyền" /> : (
        <>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, mb: 1.75 }}>
            <ErgSearchField onChange={(event) => setQuery(event.target.value)} placeholder="Tìm việc hoặc mã quyền" slotProps={{ htmlInput: { "aria-label": "Tìm việc hoặc mã quyền" } }} sx={{ flex: "1 1 240px", maxWidth: { sm: 340 } }} value={query} />
            <ErgSelect label="Sản phẩm" onChange={(event) => setProduct(event.target.value)} options={[{ label: "Tất cả", value: "" }, ...catalog.data.products.map((item) => ({ label: item.label, value: item.code }))]} size="small" slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }} sx={{ width: 240 }} value={product} />
          </Box>
          <Box sx={{ display: "grid", gap: 1.75 }}>
            {products.map((item) => (
              <AccessCard key={item.code} note={`${item.rows.length} việc`} title={item.label}>
                <TableContainer>
                  <ErgTable aria-label={item.label} stickyHeader={false} sx={{ minWidth: 560 }}>
                    <TableHead><TableRow><TableCell sx={{ width: "30%" }}>Đối tượng</TableCell><TableCell sx={{ width: "30%" }}>Việc</TableCell><TableCell>Mã quyền trên máy chủ</TableCell></TableRow></TableHead>
                    <TableBody>
                      {item.rows.map(({ action, first, resource }) => {
                        const data = DATA_CLASS[action.dataClass ?? "NORMAL"];
                        return (
                          <TableRow key={`${resource.code}:${action.code}`} sx={action.dataClass === "MONEY" ? { bgcolor: t.statusTint.warning.bg } : undefined}>
                            <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{first ? resource.label : ""}</TableCell>
                            <TableCell><Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>{action.label}{data ? <AccessChip tone={data.tone}>{data.label}</AccessChip> : null}</Box></TableCell>
                            <TableCell sx={{ color: "text.secondary", fontFamily: t.font.mono, overflowWrap: "anywhere", ...t.type.note }}>{action.permissions.join(", ")}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </ErgTable>
                </TableContainer>
              </AccessCard>
            ))}
          </Box>
          {products.length ? <Box sx={{ mt: 1.25 }}><Meta>Danh mục do hệ thống khai báo, chỉ xem. Thêm chức năng mới thì việc mới tự hiện ở đây.</Meta></Box> : <ErgEmptyState title="Không có việc nào khớp" />}
        </>
      )}
    </AccessFrame>
  );
}
