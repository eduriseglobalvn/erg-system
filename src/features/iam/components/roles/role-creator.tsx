import Box from "@mui/material/Box";
import { useEffect, useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { RoleFormFields, validateRoleForm, type RoleForm } from "@/features/iam/components/roles/role-form-fields";
import { DiffList } from "@/features/iam/components/roles/role-change-panel";
import { DraftScreensCard } from "@/features/iam/components/roles/role-screens-card";
import { RoleSwitchBoard } from "@/features/iam/components/roles/role-switch-board";
import { RolesLayout } from "@/features/iam/components/roles/roles-layout";
import { AccessPanel, NoteBox, QueryState } from "@/features/iam/components/shared/access-parts";
import { iamApi } from "@/features/iam/api/iam-api";
import { useIamCommand } from "@/features/iam/hooks/use-iam-command";
import { useRole } from "@/features/iam/hooks/use-iam-queries";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import { blankProducts, diffRefs, enabledRefs, indexCatalog, labelRefs, sortedRefs, toggleRef } from "@/features/iam/lib/role-draft";
import type { AccessCatalog, ActionRef, RoleSummary, ScopeType } from "@/features/iam/types/iam-types";

type CreatorProps = { catalog: AccessCatalog; list: ReactNode; roles: RoleSummary[]; startFrom?: string };

/** New custom role, from blank or from another role. The browser only lists the switches; the server checks what may be given. */
export function RoleCreator({ catalog, list, roles, startFrom }: CreatorProps) {
  const { go, setDirty } = useAccessConsole();
  const base = useRole(startFrom);
  const [form, setForm] = useState<{ description: string; label: string; scopeTypes?: ScopeType[] }>({ description: "", label: "" });
  // Only what the person switched by hand, so picking another base keeps it.
  const [flipped, setFlipped] = useState<ReadonlySet<ActionRef>>(new Set());
  const [attempted, setAttempted] = useState(false);
  const create = useIamCommand(iamApi.createRole, { showError: false, success: "Đã tạo vai trò" });

  const baseDetail = startFrom ? base.data : undefined;
  const products = baseDetail?.products ?? blankProducts(catalog);
  const start = enabledRefs(products);
  const draft = [...flipped].reduce<Set<ActionRef>>((refs, ref) => toggleRef(refs, ref), start);
  const value: RoleForm = { ...form, scopeTypes: form.scopeTypes ?? baseDetail?.role.scopeTypes ?? [] };
  const errors = validateRoleForm(value);
  const noSwitch = draft.size === 0;
  const dirty = Boolean(form.label || form.description || form.scopeTypes) || flipped.size > 0;
  const index = indexCatalog(catalog);
  const { added, removed } = diffRefs(start, draft);
  const waiting = Boolean(startFrom) && !base.data;

  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const pickBase = (id: string) => go({ mode: "new", tab: "roles", ...(id ? { id } : {}) });
  const submit = () => {
    setAttempted(true);
    if (Object.keys(errors).length || noSwitch) return;
    create.mutate(
      { actions: sortedRefs(draft), label: form.label.trim(), scopeTypes: value.scopeTypes, ...(form.description.trim() ? { description: form.description.trim() } : {}), ...(startFrom ? { basedOn: startFrom } : {}) },
      { onSuccess: (created) => { setDirty(false); go({ id: created.role.id, tab: "roles" }); } },
    );
  };

  return (
    <RolesLayout
      actions={
        <Box sx={{ display: "flex", gap: 1 }}>
          <ErgButton onClick={() => go({ tab: "roles", ...(startFrom ? { id: startFrom } : {}) })} variant="text">Huỷ</ErgButton>
          <ErgButton disabled={waiting} loading={create.isPending} onClick={submit}>Lưu vai trò</ErgButton>
        </Box>
      }
      list={list}
      notice={
        <AccessPanel note={baseDetail ? `So với «${baseDetail.role.label}»` : "Bắt đầu từ trống"} title="Vai trò mới">
          <Box sx={{ display: "grid", gap: 1.25 }}>
            {added.length + removed.length ? <DiffList added={labelRefs(added, index)} removed={labelRefs(removed, index)} /> : null}
            <NoteBox tone={attempted && noSwitch ? "error" : "neutral"}>{noSwitch ? "Chưa bật việc nào. Bật ít nhất một việc rồi lưu." : `Vai trò này làm được ${draft.size} việc. Chưa ai giữ vai trò cho tới khi bạn cấp.`}</NoteBox>
            {create.isError ? <NoteBox tone="error">{iamErrorText(create.error)}</NoteBox> : null}
          </Box>
        </AccessPanel>
      }
      side={<DraftScreensCard catalog={catalog} enabled={draft} />}
    >
      <RoleFormFields
        basePicker={
          <ErgSelect
            label="Bắt đầu từ vai trò"
            onChange={(event) => pickBase(event.target.value)}
            options={[{ label: "Trống", value: "" }, ...roles.map((role) => ({ label: role.label, value: role.id }))]}
            size="small"
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
            value={startFrom ?? ""}
          />
        }
        catalog={catalog}
        errors={attempted ? errors : {}}
        onChange={(patch) => setForm((current) => ({ ...current, ...patch }))}
        value={value}
      />
      {waiting ? <QueryState query={base} title="Không tải được vai trò gốc" /> : (
        <RoleSwitchBoard compareWith={startFrom ? start : undefined} enabled={draft} money={index.money} onToggle={(ref) => setFlipped((current) => toggleRef(current, ref))} products={products} />
      )}
    </RolesLayout>
  );
}
