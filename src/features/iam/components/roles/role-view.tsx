import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { RoleCompareDialog } from "@/features/iam/components/roles/role-compare-dialog";
import { RoleHeading } from "@/features/iam/components/roles/role-heading";
import { RoleMoneyCard } from "@/features/iam/components/roles/role-money-card";
import { RoleScreensCard } from "@/features/iam/components/roles/role-screens-card";
import { RoleSwitchBoard } from "@/features/iam/components/roles/role-switch-board";
import { RolesLayout } from "@/features/iam/components/roles/roles-layout";
import { NoteBox } from "@/features/iam/components/shared/access-parts";
import { iamApi } from "@/features/iam/api/iam-api";
import { useIamCommand } from "@/features/iam/hooks/use-iam-command";
import { iamRootKey } from "@/features/iam/hooks/use-iam-queries";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import { comparisonRefs, enabledRefs, indexCatalog } from "@/features/iam/lib/role-draft";
import type { AccessCatalog, RoleDetail, RoleSummary } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** One role, read-only: what it can do, which screens it opens, and what can be done with it. */
export function RoleView({ actions, catalog, detail, list, roles }: { actions?: ReactNode; catalog: AccessCatalog; detail: RoleDetail; list: ReactNode; roles: RoleSummary[] }) {
  const { abilities, go } = useAccessConsole();
  const [comparing, setComparing] = useState(false);
  const { role } = detail;
  const index = indexCatalog(catalog);
  const enabled = enabledRefs(detail.products);
  const editable = abilities.manage && role.kind !== "LOCKED";

  return (
    <RolesLayout
      actions={actions}
      list={list}
      side={<><RoleMoneyCard enabled={enabled} index={index} roleLabel={role.label} /><RoleScreensCard roleLabel={role.label} /></>}
    >
      <RoleHeading
        actions={
          <>
            <ErgButton onClick={() => setComparing(true)} size="small" variant="outlined">So sánh</ErgButton>
            {abilities.manage ? <ErgButton onClick={() => go({ id: role.id, mode: "new", tab: "roles" })} size="small" variant="outlined">Nhân bản</ErgButton> : null}
            {editable ? <ErgButton onClick={() => go({ id: role.id, mode: "edit", tab: "roles" })} size="small" variant="outlined">Sửa vai trò</ErgButton> : null}
            {editable && role.kind === "CUSTOM" ? <DeleteRoleButton role={role} /> : null}
          </>
        }
        adjusted={role.adjusted}
        catalog={catalog}
        role={role}
      />
      <RoleSwitchBoard compareWith={comparisonRefs(detail)} enabled={enabled} money={index.money} products={detail.products} />
      <Typography sx={{ color: "text.secondary", mt: 1.25, ...t.type.note }}>
        {role.kind === "LOCKED" ? "Vai trò này làm được mọi việc và không ai sửa được." : `Mỗi công tắc là một việc.${editable ? " Bấm «Sửa vai trò» để bật tắt; mọi" : " Mọi"} việc chỉ có hiệu lực trong phạm vi được cấp.`}
        {detail.otherPermissions.length ? ` Vai trò còn giữ ${detail.otherPermissions.length} quyền nền không có công tắc riêng.` : ""}
      </Typography>
      {comparing ? <RoleCompareDialog base={detail} index={index} onClose={() => setComparing(false)} roles={roles} /> : null}
    </RolesLayout>
  );
}

function DeleteRoleButton({ role }: { role: RoleSummary }) {
  const { go } = useAccessConsole();
  const [open, setOpen] = useState(false);
  const remove = useIamCommand(iamApi.deleteRole, { forget: [...iamRootKey(), "role", role.id], showError: false, success: "Đã xoá vai trò" });
  return (
    <>
      <ErgButton color="error" onClick={() => setOpen(true)} size="small" variant="outlined">Xoá</ErgButton>
      <ErgConfirmDialog
        confirmLabel="Xoá vai trò"
        description="Vai trò bị xoá hẳn. Chỉ xoá được khi không còn lượt cấp quyền nào dùng vai trò này."
        destructive
        loading={remove.isPending}
        onCancel={() => { setOpen(false); remove.reset(); }}
        onConfirm={() => remove.mutate(role.id, { onSuccess: () => go({ tab: "roles" }) })}
        open={open}
        title={`Xoá vai trò «${role.label}»?`}
      >
        {remove.isError ? <NoteBox tone="error">{iamErrorText(remove.error)}</NoteBox> : null}
      </ErgConfirmDialog>
    </>
  );
}
