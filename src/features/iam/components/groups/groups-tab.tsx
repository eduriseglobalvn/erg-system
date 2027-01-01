import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { GrantDialog } from "@/features/iam/components/grants/grant-dialog";
import { GroupFormDialog } from "@/features/iam/components/groups/group-dialogs";
import { GroupPanel } from "@/features/iam/components/groups/group-panel";
import { narrowOnly, pickedRowSx, rowOpenProps, wideOnly } from "@/features/iam/components/members/member-table";
import { AccessFrame } from "@/features/iam/components/shared/access-frame";
import { AccessAvatar, ChipRow, Meta, QueryState, RoleChip } from "@/features/iam/components/shared/access-parts";
import { useGroups } from "@/features/iam/hooks/use-iam-queries";
import { activeGrants, formatCount, uniqueText } from "@/features/iam/lib/access-text";
import type { GrantPrincipal } from "@/features/iam/lib/grant-draft";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** "Nhóm": people who get the same roles together. */
export function GroupsTab() {
  const { abilities, go, search } = useAccessConsole();
  const groups = useGroups();
  const [creating, setCreating] = useState(false);
  const [granting, setGranting] = useState<GrantPrincipal>();
  const open = (id?: string) => go({ tab: "groups", ...(id ? { id } : {}) });

  return (
    <AccessFrame actions={abilities.manage ? <ErgButton onClick={() => setCreating(true)}>Tạo nhóm</ErgButton> : undefined}>
      <Box sx={{ display: "flex", gap: 2.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {!groups.data ? <QueryState query={groups} title="Không tải được nhóm" /> : groups.data.length === 0 ? (
            <ErgEmptyState description="Tạo nhóm để cấp cùng một vai trò cho nhiều người." title="Chưa có nhóm nào" />
          ) : (
            <ErgDataTableShell scrollLabel="Bảng nhóm" sx={{ borderRadius: `${t.radius.card}px` }}>
              <ErgTable aria-label="Nhóm">
                <TableHead>
                  <TableRow><TableCell>Nhóm</TableCell><TableCell sx={wideOnly}>Thành viên</TableCell><TableCell sx={wideOnly}>Vai trò của nhóm</TableCell><TableCell sx={wideOnly}>Phạm vi</TableCell></TableRow>
                </TableHead>
                <TableBody>
                  {groups.data.map((group) => {
                    const grants = activeGrants(group.grants);
                    const chips = <ChipRow>{grants.length ? grants.map((grant) => <RoleChip key={grant.id} kind={grant.roleKind} label={grant.roleLabel} />) : <Meta>Chưa có</Meta>}</ChipRow>;
                    const scopes = uniqueText(grants.map((grant) => grant.scopeLabel)).join(" · ");
                    return (
                      <TableRow key={group.id} selected={group.id === search.id} sx={pickedRowSx(group.id === search.id)} {...rowOpenProps(() => open(group.id))}>
                        <TableCell>
                          <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}><AccessAvatar name={group.name} square /><Typography variant="subtitle2">{group.name}</Typography></Box>
                          <Box sx={{ ...narrowOnly, mt: 1 }}>
                            {chips}
                            <Box sx={{ mt: 0.5 }}><Meta>{[`${formatCount(group.memberCount)} người`, scopes].filter(Boolean).join(" · ")}</Meta></Box>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ ...wideOnly, whiteSpace: "nowrap" }}>{formatCount(group.memberCount)} người</TableCell>
                        <TableCell sx={wideOnly}>{chips}</TableCell>
                        <TableCell sx={wideOnly}>{scopes}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </ErgTable>
            </ErgDataTableShell>
          )}
          <Box sx={{ mt: 1.25 }}><Meta>Người vào nhóm nhận ngay vai trò của nhóm; ra khỏi nhóm thì mất. Quyền cấp riêng cho từng người vẫn giữ.</Meta></Box>
        </Box>
        {search.id ? <GroupPanel groupId={search.id} onClose={() => open()} onGrant={setGranting} /> : null}
      </Box>
      {creating ? <GroupFormDialog onClose={() => setCreating(false)} onSaved={(id) => { setCreating(false); open(id); }} /> : null}
      {granting ? <GrantDialog onClose={() => setGranting(undefined)} principal={granting} /> : null}
    </AccessFrame>
  );
}
