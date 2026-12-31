import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { AccessChip } from "@/features/iam/components/shared/access-parts";
import { useRoles } from "@/features/iam/hooks/use-iam-queries";
import { formatCount, ROLE_KIND_LABEL, scopeTypesText } from "@/features/iam/lib/access-text";
import type { AccessCatalog, RoleSummary } from "@/features/iam/types/iam-types";
import { formatDateVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Name, kind, description and the facts line of a role. `hint` continues the description. */
export function RoleHeading({ actions, adjusted, catalog, hint, role }: { actions?: ReactNode; adjusted: number; catalog?: AccessCatalog; hint?: string; role: RoleSummary }) {
  const origin = useRoles().data?.find((item) => item.id === role.basedOn)?.label;
  const builtIn = role.kind === "BUILT_IN";
  const facts: Array<[string, string]> = [
    [formatCount(role.holders), " người đang giữ"],
    ["Cấp được ở: ", scopeTypesText(role.scopeTypes, catalog)],
    ["Sửa lần cuối: ", formatDateVi(role.updatedAt) || "chưa có"],
    ...(origin ? [["Tạo từ: ", origin] as [string, string]] : []),
  ];
  return (
    <Box sx={{ mb: 1.75 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" }}>
        <Box sx={{ flex: "1 1 320px", minWidth: 0 }}>
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.75 }}>
            <Typography component="h2" sx={{ mr: 0.5 }} variant="h4">{role.label}</Typography>
            <AccessChip tone="outline">{ROLE_KIND_LABEL[role.kind]}</AccessChip>
            {builtIn && adjusted > 0 ? <AccessChip tone="warning">Đã chỉnh {adjusted} chỗ so với mặc định</AccessChip> : null}
            {role.externalAllowed ? <AccessChip tone="outline">Cấp được cho người ngoài</AccessChip> : null}
          </Box>
          <Typography sx={{ color: "text.secondary", maxWidth: 720, mt: 0.5 }} variant="body2">{[role.description, hint].filter(Boolean).join(" ")}</Typography>
        </Box>
        {actions ? <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>{actions}</Box> : null}
      </Box>
      <Box sx={{ color: "text.secondary", columnGap: 3, display: "flex", flexWrap: "wrap", mt: 1.5, rowGap: 0.5, ...t.type.note, "& b": { color: "text.primary", fontWeight: "fontWeightBold" } }}>
        <span><b>{facts[0][0]}</b>{facts[0][1]}</span>
        {facts.slice(1).map(([label, value]) => <span key={label}>{label}<b>{value}</b></span>)}
        {role.exclusive ? <span>Không giữ kèm vai trò khác</span> : null}
        {builtIn && adjusted === 0 ? <span>Chưa chỉnh so với mặc định</span> : null}
      </Box>
    </Box>
  );
}
