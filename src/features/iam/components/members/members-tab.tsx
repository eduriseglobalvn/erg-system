import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import TablePagination from "@mui/material/TablePagination";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { GrantDialog } from "@/features/iam/components/grants/grant-dialog";
import { MemberPanel } from "@/features/iam/components/members/member-panel";
import { MemberTable } from "@/features/iam/components/members/member-table";
import { AccessFrame } from "@/features/iam/components/shared/access-frame";
import { Meta, QueryState } from "@/features/iam/components/shared/access-parts";
import { ScopeSearchField } from "@/features/iam/components/shared/scope-search-field";
import { useMembers, useRoles } from "@/features/iam/hooks/use-iam-queries";
import { formatCount } from "@/features/iam/lib/access-text";
import type { GrantPrincipal } from "@/features/iam/lib/grant-draft";
import type { ScopeOption } from "@/features/iam/types/iam-types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const KINDS = [{ label: "Tất cả", value: "" }, { label: "Nhân sự", value: "false" }, { label: "Người ngoài tổ chức", value: "true" }];

/** "Thành viên": who holds which role, where. */
export function MembersTab() {
  const { abilities, go, search } = useAccessConsole();
  const roles = useRoles().data ?? [];
  const [text, setText] = useState("");
  const [scope, setScope] = useState<ScopeOption | null>(null);
  const [external, setExternal] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);
  const [granting, setGranting] = useState<{ principal?: GrantPrincipal }>();
  const query = useDebouncedValue(text.trim());
  const members = useMembers({
    dormantDays: search.dormantDays,
    external: external ? external === "true" : undefined,
    page,
    query,
    roleId: search.role,
    scopeId: scope?.id,
    scopeType: scope?.type,
    size,
  });
  const dormant = search.dormantDays ? { dormantDays: search.dormantDays } : {};
  const openMember = (id?: string) => go({ tab: "members", ...dormant, ...(search.role ? { role: search.role } : {}), ...(id ? { id } : {}) });
  const total = members.data?.total ?? 0;

  return (
    <AccessFrame actions={abilities.assign ? <ErgButton onClick={() => setGranting({})}>Cấp quyền</ErgButton> : undefined}>
      <Box sx={{ display: "flex", gap: 2.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 1.25, mb: 1.75 }}>
            <ErgSearchField onChange={(event) => { setText(event.target.value); setPage(0); }} placeholder="Tìm theo tên hoặc email" slotProps={{ htmlInput: { "aria-label": "Tìm thành viên" } }} sx={{ flex: "1 1 240px", maxWidth: { sm: 340 } }} value={text} />
            <ErgSelect
              label="Vai trò"
              onChange={(event) => { setPage(0); go({ tab: "members", ...dormant, ...(event.target.value ? { role: event.target.value } : {}) }); }}
              options={[{ label: "Tất cả", value: "" }, ...roles.map((role) => ({ label: role.label, value: role.id }))]}
              size="small"
              slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
              sx={{ width: 190 }}
              value={roles.some((role) => role.id === search.role) ? search.role : ""}
            />
            <ScopeSearchField label="Phạm vi" onChange={(next) => { setScope(next); setPage(0); }} types={["CENTER", "SCHOOL", "CLASS"]} value={scope} />
            <ErgSelect label="Loại" onChange={(event) => { setExternal(event.target.value); setPage(0); }} options={KINDS} size="small" slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }} sx={{ width: 190 }} value={external} />
            {search.dormantDays ? <Chip label={`Không đăng nhập ${search.dormantDays} ngày`} onDelete={() => { setPage(0); go({ tab: "members", ...(search.role ? { role: search.role } : {}) }); }} sx={{ alignSelf: "center" }} /> : null}
          </Box>
          {!members.data ? <QueryState query={members} title="Không tải được thành viên" /> : members.data.items.length === 0 ? (
            <ErgEmptyState description="Thử bỏ bớt bộ lọc hoặc tìm bằng email." title="Không có thành viên nào khớp" />
          ) : (
            <>
              <MemberTable members={members.data.items} onOpen={openMember} pickedId={search.id} />
              <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", mt: 1 }}>
                <Meta>Hiện {formatCount(members.data.items.length)} trên {formatCount(total)} người. Học sinh nhận quyền tự động theo lớp và không hiện ở đây.</Meta>
                <TablePagination
                  component="div"
                  count={total}
                  onPageChange={(_, next) => setPage(next)}
                  onRowsPerPageChange={(event) => { setSize(Number(event.target.value)); setPage(0); }}
                  page={page}
                  rowsPerPage={size}
                  rowsPerPageOptions={[25, 50, 100]}
                />
              </Box>
            </>
          )}
        </Box>
        {search.id ? <MemberPanel onClose={() => openMember()} onGrant={(principal) => setGranting({ principal })} userId={search.id} /> : null}
      </Box>
      {granting ? <GrantDialog onClose={() => setGranting(undefined)} principal={granting.principal} /> : null}
    </AccessFrame>
  );
}
