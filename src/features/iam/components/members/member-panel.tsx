import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { GrantCard } from "@/features/iam/components/grants/grant-card";
import { EnterAccountDialog } from "@/features/iam/components/members/enter-account-dialog";
import { ExplainAccess } from "@/features/iam/components/members/explain-access";
import { AccessAvatar, AccessChip, Meta, QueryState, SectionTitle } from "@/features/iam/components/shared/access-parts";
import { SidePanel } from "@/features/iam/components/shared/side-panel";
import { useMember } from "@/features/iam/hooks/use-iam-queries";
import { activeGrants, uniqueText } from "@/features/iam/lib/access-text";
import type { GrantPrincipal } from "@/features/iam/lib/grant-draft";
import type { MemberDetail } from "@/features/iam/types/iam-types";
import { formatDateVi } from "@/domain/formatters/format-date";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

/** One person: their grants, what they can do and why, and what changed lately. */
export function MemberPanel({ onClose, onGrant, userId }: { onClose: () => void; onGrant: (principal: GrantPrincipal) => void; userId: string }) {
  const query = useMember(userId);
  return (
    <SidePanel onClose={onClose} title={query.data?.fullName ?? "Chi tiết thành viên"}>
      {query.data ? <MemberBody key={userId} member={query.data} onGrant={onGrant} /> : <QueryState query={query} rows={6} title="Không tải được thành viên" />}
    </SidePanel>
  );
}

function MemberBody({ member, onGrant }: { member: MemberDetail; onGrant: (principal: GrantPrincipal) => void }) {
  const { abilities } = useAccessConsole();
  const [entering, setEntering] = useState(false);
  const grants = activeGrants(member.grants);
  const groups = uniqueText(grants.map((grant) => grant.viaGroupName ?? ""));
  const products = member.products.filter((product) => product.enabledActions > 0);
  // The contract has no history call for one person, so this is read off their grants, ended ones included.
  const recent = member.grants.filter((grant) => grant.grantedAt).sort((a, b) => String(b.grantedAt).localeCompare(String(a.grantedAt))).slice(0, 5);
  return (
    <>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, pr: 4 }}>
        <AccessAvatar name={member.fullName} size={44} />
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="h4">{member.fullName}</Typography>
          <Meta>{member.email}{groups.length ? ` · thuộc nhóm ${groups.join(", ")}` : ""}</Meta>
        </Box>
      </Box>
      {member.external ? <Box sx={{ mt: 1 }}><AccessChip tone="warning">Tài khoản ngoài tổ chức</AccessChip></Box> : null}
      {abilities.everything && member.userId !== getCurrentAccountId("lcms") ? (
        <Box sx={{ mt: 1.5 }}><ErgButton onClick={() => setEntering(true)} size="small" variant="outlined">Vào hộ tài khoản</ErgButton></Box>
      ) : null}
      {entering ? <EnterAccountDialog name={member.fullName} onClose={() => setEntering(false)} userId={member.userId} /> : null}
      <SectionTitle>Lượt cấp quyền ({grants.length})</SectionTitle>
      <Box sx={{ display: "grid", gap: 1 }}>
        {grants.map((grant) => <GrantCard external={member.external} grant={grant} key={grant.id} owner={member.fullName} />)}
        {grants.length ? null : <Meta>Chưa có lượt cấp nào đang hiệu lực.</Meta>}
        {abilities.assign ? <Box><ErgButton onClick={() => onGrant({ external: member.external, id: member.userId, name: member.fullName, type: "USER" })} size="small" variant="outlined">Cấp thêm quyền</ErgButton></Box> : null}
      </Box>
      <SectionTitle>Kiểm tra quyền hiệu lực</SectionTitle>
      <ExplainAccess userId={member.userId} />
      <SectionTitle>Làm được gì</SectionTitle>
      {products.map((product) => (
        <Box key={product.code} sx={{ display: "flex", gap: 1, justifyContent: "space-between", py: 0.375 }}>
          <Typography variant="body2">{product.label}</Typography><Meta>{product.enabledActions} trên {product.totalActions} việc</Meta>
        </Box>
      ))}
      <Meta>{products.length ? `Mở được ${member.screens.length} màn hình.` : "Chưa làm được việc nào."}</Meta>
      {recent.length ? (
        <>
          <SectionTitle>Thay đổi gần đây</SectionTitle>
          {recent.map((grant) => (
            <Meta key={grant.id}>
              {formatDateVi(grant.grantedAt)} · {grant.grantedByName ? `${grant.grantedByName} cấp` : "Cấp"} {grant.roleLabel} tại {grant.scopeLabel}
              {grant.status === "REVOKED" ? " (đã thu hồi)" : grant.status === "EXPIRED" ? " (đã hết hạn)" : ""}
            </Meta>
          ))}
        </>
      ) : null}
    </>
  );
}
