import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { GrantDialog } from "@/features/iam/components/grants/grant-dialog";
import { ActivityColumns, HolderBars, RoleMatrix } from "@/features/iam/components/overview/overview-charts";
import { ReviewList } from "@/features/iam/components/overview/review-list";
import { AccessFrame } from "@/features/iam/components/shared/access-frame";
import { AccessCard, Meta, QueryState } from "@/features/iam/components/shared/access-parts";
import { useAccessCatalog, useAccessOverview } from "@/features/iam/hooks/use-iam-queries";
import { formatCount } from "@/features/iam/lib/access-text";
import { indexCatalog } from "@/features/iam/lib/role-draft";
import type { AccessOverview } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

function kpis({ denied14Days, grants, groups, members, roles }: AccessOverview) {
  return [
    { hint: `${formatCount(groups)} nhóm`, label: "Thành viên", value: members },
    { hint: `${roles.locked} khoá, ${roles.builtIn} có sẵn, ${roles.custom} tuỳ chỉnh`, label: "Vai trò", value: roles.total },
    { hint: `${formatCount(grants.withExpiry)} lượt có thời hạn`, label: "Lượt cấp quyền", value: grants.total },
    { hint: "trong 30 ngày tới", label: "Sắp hết hạn", value: grants.expiringIn30Days },
    ...(denied14Days === null ? [] : [{ hint: "trong 14 ngày qua", label: "Bị từ chối", value: denied14Days }]),
  ];
}

/** "Tổng quan": how access is spread and what needs a look. */
export function OverviewTab() {
  const { abilities, go } = useAccessConsole();
  const overview = useAccessOverview();
  const index = indexCatalog(useAccessCatalog().data);
  const [granting, setGranting] = useState(false);
  const data = overview.data;
  // The server leaves the log figures out for someone who may not read the log.
  const hasLog = abilities.readAudit && data?.denied14Days !== null;

  return (
    <AccessFrame actions={abilities.assign ? <ErgButton onClick={() => setGranting(true)}>Cấp quyền</ErgButton> : undefined}>
      {data ? (
        <Box sx={{ display: "grid", gap: 1.75 }}>
          <Box sx={{ display: "grid", gap: 1.75, gridTemplateColumns: { lg: `repeat(${hasLog ? 5 : 4}, minmax(0, 1fr))`, sm: "repeat(3, minmax(0, 1fr))", xs: "repeat(2, minmax(0, 1fr))" } }}>
            {kpis(data).map((item) => (
              <Box data-testid="access-kpi" key={item.label} sx={{ bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, px: 2, py: 1.75 }}>
                <Meta>{item.label}</Meta><Typography sx={t.type.stat}>{formatCount(item.value)}</Typography><Meta>{item.hint}</Meta>
              </Box>
            ))}
          </Box>
          <Box sx={{ display: "grid", gap: 1.75, gridTemplateColumns: { lg: hasLog ? "5fr 7fr" : "1fr", xs: "minmax(0, 1fr)" } }}>
            <AccessCard note={`Hiện với người có quyền «${index.permissionLabel("rbac.role.read")}»`} title="Người giữ từng vai trò"><HolderBars holders={data.holders} /></AccessCard>
            {hasLog ? <AccessCard note={`Hiện với người có quyền «${index.permissionLabel("audit.read")}»`} title="Thao tác được ghi nhật ký, 14 ngày qua"><ActivityColumns activity={data.activity} /></AccessCard> : null}
          </Box>
          <Box sx={{ alignItems: "start", display: "grid", gap: 1.75, gridTemplateColumns: { lg: "7fr 5fr", xs: "minmax(0, 1fr)" } }}>
            <AccessCard note="Ô càng đậm là càng nhiều quyền trong sản phẩm đó" title="Số việc đang bật của từng vai trò theo sản phẩm"><RoleMatrix matrix={data.matrix} onOpenRole={(id) => go({ id, tab: "roles" })} /></AccessCard>
            <AccessCard title="Cần xem lại"><ReviewList items={data.review} /></AccessCard>
          </Box>
        </Box>
      ) : <QueryState query={overview} title="Không tải được tổng quan" />}
      {granting ? <GrantDialog onClose={() => setGranting(false)} /> : null}
    </AccessFrame>
  );
}
