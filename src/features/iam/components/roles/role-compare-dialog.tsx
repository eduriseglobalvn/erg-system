import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { Meta, QueryState } from "@/features/iam/components/shared/access-parts";
import { useRole } from "@/features/iam/hooks/use-iam-queries";
import { diffRefs, enabledRefs, type CatalogIndex } from "@/features/iam/lib/role-draft";
import type { RoleDetail, RoleSummary } from "@/features/iam/types/iam-types";

/** What each of two roles can do that the other cannot. */
export function RoleCompareDialog({ base, index, onClose, roles }: { base: RoleDetail; index: CatalogIndex; onClose: () => void; roles: RoleSummary[] }) {
  const others = roles.filter((role) => role.id !== base.role.id);
  const [otherId, setOtherId] = useState(others[0]?.id ?? "");
  const other = useRole(otherId || undefined);
  const diff = other.data ? diffRefs(enabledRefs(base.products), enabledRefs(other.data.products)) : undefined;
  const column = (title: string, refs: string[]) => (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="subtitle2">{title}</Typography>
      <Meta>{refs.length} việc</Meta>
      {refs.length ? null : <Meta>Không có việc nào riêng.</Meta>}
      {refs.map((ref) => <Typography key={ref} sx={{ py: 0.375 }} variant="body2">{index.labelOf(ref)}</Typography>)}
    </Box>
  );
  return (
    <ErgDialog actions={<ErgButton onClick={onClose} variant="text">Đóng</ErgButton>} maxWidth="md" onClose={onClose} open title={`So sánh «${base.role.label}»`}>
      <Box sx={{ display: "grid", gap: 2 }}>
        <ErgSelect label="Với vai trò" onChange={(event) => setOtherId(event.target.value)} options={others.map((role) => ({ label: role.label, value: role.id }))} size="small" value={otherId} />
        {!diff ? <QueryState query={other} rows={4} title="Không tải được vai trò để so sánh" /> : diff.added.length + diff.removed.length === 0 ? (
          <Typography variant="body2">Hai vai trò làm được những việc như nhau.</Typography>
        ) : (
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { sm: "1fr 1fr", xs: "1fr" } }}>
            {column(`Chỉ «${base.role.label}» làm được`, diff.removed)}
            {column(`Chỉ «${other.data?.role.label}» làm được`, diff.added)}
          </Box>
        )}
      </Box>
    </ErgDialog>
  );
}
