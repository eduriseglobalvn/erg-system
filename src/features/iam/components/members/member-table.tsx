import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import { AccessAvatar, AccessChip, ChipRow, Meta, RoleChip } from "@/features/iam/components/shared/access-parts";
import { activeGrants, lastSeenText, uniqueText } from "@/features/iam/lib/access-text";
import type { Member } from "@/features/iam/types/iam-types";
import { formatDateVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Enter / Space open a row the way a click does. */
export const rowOpenProps = (onOpen: () => void) => ({
  hover: true,
  onClick: onOpen,
  onKeyDown: (event: React.KeyboardEvent) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onOpen(); } },
  tabIndex: 0,
});

export const pickedRowSx = (picked: boolean) => ({ cursor: "pointer", ...(picked ? { "& td": { bgcolor: t.color.primarySofter } } : {}) });

function scopeNotes(member: Member) {
  const grants = activeGrants(member.grants);
  const soonest = grants.map((grant) => grant.expiresAt).filter((value): value is string => Boolean(value)).sort()[0];
  return [
    ...uniqueText(grants.map((grant) => grant.viaGroupName ?? "")).map((name) => `qua nhóm ${name}`),
    ...(soonest ? [`hết hạn ${formatDateVi(soonest)}`] : []),
  ].join(" · ");
}

export function MemberTable({ members, onOpen, pickedId }: { members: Member[]; onOpen: (userId: string) => void; pickedId?: string }) {
  return (
    <ErgDataTableShell scrollLabel="Bảng thành viên" sx={{ borderRadius: `${t.radius.card}px` }}>
      <ErgTable aria-label="Thành viên">
        <TableHead>
          <TableRow><TableCell>Thành viên</TableCell><TableCell>Vai trò</TableCell><TableCell>Phạm vi</TableCell><TableCell>Hoạt động gần nhất</TableCell></TableRow>
        </TableHead>
        <TableBody>
          {members.map((member) => {
            const grants = activeGrants(member.grants);
            const roles = [...new Map(grants.map((grant) => [grant.roleId, grant])).values()];
            return (
              <TableRow key={member.userId} selected={member.userId === pickedId} sx={pickedRowSx(member.userId === pickedId)} {...rowOpenProps(() => onOpen(member.userId))}>
                <TableCell>
                  <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
                    <AccessAvatar name={member.fullName} />
                    <Box sx={{ minWidth: 0 }}><Typography variant="subtitle2">{member.fullName}</Typography><Meta>{member.email}</Meta></Box>
                  </Box>
                </TableCell>
                <TableCell>
                  <ChipRow>
                    {roles.map((grant) => <RoleChip key={grant.roleId} kind={grant.roleKind} label={grant.roleLabel} />)}
                    {roles.length ? null : <Meta>Chưa có</Meta>}
                    {member.external ? <AccessChip tone="warning">Ngoài tổ chức</AccessChip> : null}
                  </ChipRow>
                </TableCell>
                <TableCell><Typography variant="body2">{uniqueText(grants.map((grant) => grant.scopeLabel)).join(" · ")}</Typography><Meta>{scopeNotes(member)}</Meta></TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}><Meta>{lastSeenText(member.lastLoginAt)}</Meta></TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </ErgTable>
    </ErgDataTableShell>
  );
}
