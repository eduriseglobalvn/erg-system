import Box from "@mui/material/Box";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { RoleChangePanel } from "@/features/iam/components/roles/role-change-panel";
import { RoleFormFields, validateRoleForm, type RoleForm } from "@/features/iam/components/roles/role-form-fields";
import { RoleHeading } from "@/features/iam/components/roles/role-heading";
import { RoleMoneyCard } from "@/features/iam/components/roles/role-money-card";
import { DraftScreensCard, RoleScreensCard } from "@/features/iam/components/roles/role-screens-card";
import { RoleSwitchBoard } from "@/features/iam/components/roles/role-switch-board";
import { RolesLayout } from "@/features/iam/components/roles/roles-layout";
import { NoteBox } from "@/features/iam/components/shared/access-parts";
import { iamApi } from "@/features/iam/api/iam-api";
import { useIamCommand } from "@/features/iam/hooks/use-iam-command";
import { iamRootKey } from "@/features/iam/hooks/use-iam-queries";
import { iamErrorCode, iamErrorText } from "@/features/iam/lib/iam-errors";
import { comparisonRefs, diffRefs, enabledRefs, indexCatalog, lockedRefs, rebaseRefs, sortedRefs, toggleRef } from "@/features/iam/lib/role-draft";
import type { AccessCatalog, RoleDetail, UpdateRoleInput } from "@/features/iam/types/iam-types";

const formOf = ({ role }: RoleDetail): RoleForm => ({ description: role.description ?? "", label: role.label, scopeTypes: role.scopeTypes });

/**
 * Switch editor of an existing role. `base` is the version the person started from and does not follow background
 * refreshes: its `version` goes with the save, so somebody else's edit in between comes back as a conflict.
 */
export function RoleEditor({ catalog, detail, list }: { catalog: AccessCatalog; detail: RoleDetail; list: ReactNode }) {
  const { go, setDirty } = useAccessConsole();
  const client = useQueryClient();
  const [base, setBase] = useState(detail);
  const [draft, setDraft] = useState(() => enabledRefs(detail.products));
  const [form, setForm] = useState(() => formOf(detail));
  const [attempted, setAttempted] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const save = useIamCommand((input: UpdateRoleInput) => iamApi.updateRole(base.role.id, input), { showError: false, success: "Đã lưu vai trò" });
  const restore = useIamCommand(() => iamApi.restoreRole(base.role.id), { showError: false, success: "Đã khôi phục mặc định" });
  const reload = useIamCommand(() => iamApi.role(base.role.id));

  const custom = base.role.kind === "CUSTOM";
  const saved = enabledRefs(base.products);
  const { added, removed } = diffRefs(saved, draft);
  const switchesDirty = added.length + removed.length > 0;
  const dirty = switchesDirty || (custom && JSON.stringify(form) !== JSON.stringify(formOf(base)));
  const defaults = comparisonRefs(base);
  const errors = custom ? validateRoleForm(form) : {};
  const index = indexCatalog(catalog);
  const actions = sortedRefs(draft);
  const compared = defaults ? diffRefs(defaults, draft) : undefined;
  const conflict = iamErrorCode(save.error) === "ROLE_VERSION_CONFLICT";

  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const finish = (next: RoleDetail) => {
    client.setQueryData([...iamRootKey(), "role", next.role.id], next);
    setDirty(false);
    go({ id: next.role.id, tab: "roles" });
  };
  const submit = () => {
    setAttempted(true);
    if (Object.keys(errors).length) return;
    const meta = custom ? { description: form.description.trim(), label: form.label.trim(), scopeTypes: form.scopeTypes } : {};
    save.mutate({ ...meta, actions, version: base.role.version }, { onSuccess: finish });
  };
  const loadNewest = () => reload.mutate(undefined, {
    onSuccess: (newest) => {
      setDraft(rebaseRefs(saved, draft, enabledRefs(newest.products)));
      setBase(newest);
      save.reset();
    },
  });
  const reset = () => { setDraft(saved); setForm(formOf(base)); save.reset(); };

  const saveError = save.isError ? (
    <NoteBox tone="error">
      {iamErrorText(save.error)}
      {conflict ? <Box sx={{ mt: 1 }}><ErgButton loading={reload.isPending} onClick={loadNewest} size="small" variant="outlined">Tải bản mới, giữ thay đổi của tôi</ErgButton></Box> : null}
    </NoteBox>
  ) : null;

  return (
    <RolesLayout
      actions={
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <ErgButton onClick={() => go({ id: base.role.id, tab: "roles" })} variant="text">Huỷ</ErgButton>
          {custom ? null : <ErgButton disabled={base.role.adjusted === 0} onClick={() => setRestoring(true)} variant="outlined">Khôi phục mặc định</ErgButton>}
          <ErgButton disabled={!dirty || conflict} loading={save.isPending} onClick={submit}>{custom ? "Lưu vai trò" : "Lưu thay đổi"}</ErgButton>
        </Box>
      }
      list={list}
      notice={<RoleChangePanel actions={actions} dirty={switchesDirty} note={saveError} onReset={reset} roleId={base.role.id} roleLabel={base.role.label} />}
      side={
        <>
          <RoleMoneyCard enabled={draft} index={index} roleLabel={base.role.label} />
          {custom ? <DraftScreensCard catalog={catalog} enabled={draft} /> : <RoleScreensCard roleLabel={base.role.label} />}
        </>
      }
    >
      <RoleHeading
        adjusted={compared ? compared.added.length + compared.removed.length : 0}
        catalog={catalog}
        hint={`Mỗi công tắc là một việc; bật là được làm, tắt là không.${defaults ? ` Viền cam là chỗ khác với ${custom ? "vai trò gốc" : "mặc định"}.` : ""}`}
        role={base.role}
      />
      {custom ? <RoleFormFields catalog={catalog} errors={attempted ? errors : {}} onChange={(patch) => setForm((current) => ({ ...current, ...patch }))} value={form} /> : null}
      <RoleSwitchBoard compareWith={defaults} enabled={draft} locked={lockedRefs(base.products)} money={index.money} onToggle={(ref) => setDraft((current) => toggleRef(current, ref))} products={base.products} />
      <ErgConfirmDialog
        confirmLabel="Khôi phục mặc định"
        description="Mọi công tắc trở về như lúc hệ thống tạo vai trò. Các chỗ đã chỉnh và thay đổi chưa lưu sẽ mất."
        impact={`Ảnh hưởng ${base.role.holders} người đang giữ vai trò này, có hiệu lực ngay.`}
        loading={restore.isPending}
        onCancel={() => { setRestoring(false); restore.reset(); }}
        onConfirm={() => restore.mutate(undefined, { onSuccess: finish })}
        open={restoring}
        title={`Khôi phục mặc định «${base.role.label}»?`}
      >
        {restore.isError ? <NoteBox tone="error">{iamErrorText(restore.error)}</NoteBox> : null}
      </ErgConfirmDialog>
    </RolesLayout>
  );
}
