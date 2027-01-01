import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { Meta, QueryState } from "@/features/iam/components/shared/access-parts";
import { useGrants, useRoles } from "@/features/iam/hooks/use-iam-queries";
import { expiryText, formatCount } from "@/features/iam/lib/access-text";
import type { AccessSearch } from "@/features/iam/lib/access-search";
import type { ReviewItem } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const SEVERITY = {
  INFO: { dot: t.statusTint.info.dot, label: "Thông tin" },
  RISK: { dot: t.statusTint.error.dot, label: "Rủi ro" },
  WARN: { dot: t.statusTint.warning.dot, label: "Cần chú ý" },
};

/** The same limit the server counts this item with. */
const DORMANT_DAYS = 90;

/** "Cần xem lại": what the server flagged, each with the place to act on it. Unknown codes still show, without a button. */
export function ReviewList({ items }: { items: ReviewItem[] }) {
  const { go } = useAccessConsole();
  const roleQuery = useRoles();
  const roles = roleQuery.data ?? [];
  const [expiring, setExpiring] = useState(false);
  const locked = roles.find((role) => role.kind === "LOCKED");
  const adjusted = roles.find((role) => role.adjusted > 0);
  const unused = roles.find((role) => role.holders === 0);
  const toRole = (role?: { id: string }): AccessSearch => ({ tab: "roles", ...(role ? { id: role.id } : {}) });
  const targets: Record<string, () => void> = {
    ADMIN_HOLDERS: () => go({ tab: "members", ...(locked ? { role: locked.id } : {}) }),
    DORMANT_WITH_ACCESS: () => go({ dormantDays: DORMANT_DAYS, tab: "members" }),
    GRANTS_EXPIRING: () => setExpiring(true),
    ROLES_ADJUSTED: () => go(toRole(adjusted)),
    ROLES_UNUSED: () => go(toRole(unused)),
  };

  return (
    <>
      {items.map((item) => (
        <Box key={item.code} sx={{ alignItems: "center", borderTop: `1px solid ${t.color.divider}`, display: "flex", gap: 1.5, px: 2, py: 1.5 }}>
          <Box aria-label={SEVERITY[item.severity]?.label} role="img" sx={{ bgcolor: SEVERITY[item.severity]?.dot, borderRadius: "50%", flexShrink: 0, height: 8, width: 8 }} />
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="subtitle2">{item.title}</Typography><Meta>{item.detail}</Meta></Box>
          {targets[item.code] ? <ErgButton aria-label={`Xem: ${item.title}`} disabled={roleQuery.isPending} onClick={targets[item.code]} size="small" variant="outlined">Xem</ErgButton> : null}
        </Box>
      ))}
      {items.length ? null : <Box sx={{ p: 2 }}><Meta>Không có gì cần xem lại.</Meta></Box>}
      {expiring ? <ExpiringGrantsDialog onClose={() => setExpiring(false)} /> : null}
    </>
  );
}

function ExpiringGrantsDialog({ onClose }: { onClose: () => void }) {
  const { go } = useAccessConsole();
  const grants = useGrants({ expiringWithinDays: 30, page: 0, size: 50, status: "ACTIVE" });
  return (
    <ErgDialog actions={<ErgButton onClick={onClose} variant="text">Đóng</ErgButton>} onClose={onClose} open title="Lượt cấp hết hạn trong 30 ngày">
      {!grants.data ? <QueryState query={grants} rows={4} title="Không tải được lượt cấp" /> : (
        <>
          {grants.data.items.map((grant) => (
            <Box key={grant.id} sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", gap: 1.5, py: 1.25 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="subtitle2">{grant.principalName}</Typography><Meta>{grant.roleLabel} tại {grant.scopeLabel} · {expiryText(grant)}</Meta></Box>
              <ErgButton aria-label={`Mở ${grant.principalName}`} onClick={() => go({ id: grant.principalId, tab: grant.principalType === "GROUP" ? "groups" : "members" })} size="small" variant="outlined">Mở</ErgButton>
            </Box>
          ))}
          {grants.data.items.length ? null : <Meta>Không còn lượt cấp nào sắp hết hạn.</Meta>}
          {grants.data.total > grants.data.items.length ? <Meta>Hiện {formatCount(grants.data.items.length)} trên {formatCount(grants.data.total)} lượt.</Meta> : null}
        </>
      )}
    </ErgDialog>
  );
}
