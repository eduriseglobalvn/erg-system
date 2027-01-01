import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { Meta, RoleChip } from "@/features/iam/components/shared/access-parts";
import { useAccessScreens, useMember, useRole } from "@/features/iam/hooks/use-iam-queries";
import type { GrantDraft } from "@/features/iam/lib/grant-draft";
import type { RoleSummary } from "@/features/iam/types/iam-types";
import { formatDateVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const Line = ({ children, label }: { children: ReactNode; label: string }) => <Box><Meta>{label}</Meta><Typography component="div" variant="subtitle2">{children}</Typography></Box>;

/** Right column of the grant dialog: what is being given, and what the person gains from it. */
export function GrantSummary({ draft, role }: { draft: GrantDraft; role?: RoleSummary }) {
  const detail = useRole(role?.id).data;
  const { principal } = draft;
  const member = useMember(principal?.type === "USER" ? principal.id : undefined).data;
  const roleScreens = (useAccessScreens().data ?? []).filter((screen) => role && screen.roles.includes(role.label));
  const gained = member ? roleScreens.filter((screen) => !member.screens.some((held) => held.code === screen.code)) : roleScreens;
  const expiry = draft.expiry === undefined ? "Chọn ở bước sau" : draft.expiry === null ? "Không thời hạn" : formatDateVi(draft.expiry) ? `Đến hết ${formatDateVi(draft.expiry)}` : "Chưa hợp lệ";
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <Typography variant="subtitle2">Tóm tắt lượt cấp</Typography>
      <Box sx={{ bgcolor: t.color.surfaceMuted, border: `1px solid ${t.color.divider}`, borderRadius: `${t.radius.control}px`, display: "grid", gap: 1, px: 1.75, py: 1.5 }}>
        <Line label="Ai">{principal?.name ?? "Chưa chọn"}</Line>
        <Line label="Vai trò">{role ? <RoleChip kind={role.kind} label={role.label} /> : "Chưa chọn"}</Line>
        <Line label="Phạm vi">{draft.scope?.label ?? "Chưa chọn"}</Line>
        <Line label="Thời hạn">{expiry}</Line>
      </Box>
      {detail?.canDo.length ? <Box><Typography variant="subtitle2">Vai trò này làm được</Typography><Meta>{detail.canDo.join(" · ")}</Meta></Box> : null}
      {detail?.cannotDo.length ? <Box><Typography variant="subtitle2">Không làm được</Typography><Meta>{detail.cannotDo.join(" · ")}</Meta></Box> : null}
      {role && principal && roleScreens.length ? (
        <Box>
          <Typography variant="subtitle2">{gained.length ? `Mở thêm được ${gained.length} màn hình` : "Không mở thêm màn hình nào"}</Typography>
          <Meta>{gained.slice(0, 8).map((screen) => screen.label).join(" · ")}{gained.length > 8 ? ` và ${gained.length - 8} màn hình khác` : ""}</Meta>
        </Box>
      ) : null}
    </Box>
  );
}
