import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { RoleCreator } from "@/features/iam/components/roles/role-creator";
import { RoleEditor } from "@/features/iam/components/roles/role-editor";
import { RoleList } from "@/features/iam/components/roles/role-list";
import { RoleView } from "@/features/iam/components/roles/role-view";
import { RolesLayout } from "@/features/iam/components/roles/roles-layout";
import { QueryState } from "@/features/iam/components/shared/access-parts";
import { useAccessCatalog, useRole, useRoles } from "@/features/iam/hooks/use-iam-queries";

/** "Vai trò": pick a role, then look at it, edit it (`mode=edit`) or start a new one (`mode=new`, `id` = the role to start from). */
export function RolesTab() {
  const { abilities, go, search } = useAccessConsole();
  const catalog = useAccessCatalog();
  const roles = useRoles();
  const creating = search.mode === "new" && abilities.manage;
  const selectedId = search.id ?? (creating ? undefined : roles.data?.[0]?.id);
  const role = useRole(selectedId);

  const list = <RoleList onSelect={(id) => go({ id, tab: "roles" })} roles={roles.data ?? []} selectedId={creating ? undefined : selectedId} />;
  const createButton = abilities.manage ? <ErgButton onClick={() => go({ mode: "new", tab: "roles" })}>Tạo vai trò tuỳ chỉnh</ErgButton> : undefined;

  if (!roles.data || !catalog.data) {
    return <RolesLayout actions={createButton} list={null}><QueryState query={roles.data ? catalog : roles} title="Không tải được vai trò" /></RolesLayout>;
  }
  if (creating) return <RoleCreator catalog={catalog.data} list={list} roles={roles.data} startFrom={search.id} />;
  if (!selectedId) return <RolesLayout actions={createButton} list={list}><ErgEmptyState title="Chưa có vai trò nào" /></RolesLayout>;
  if (!role.data) return <RolesLayout actions={createButton} list={list}><QueryState query={role} rows={12} title="Không tải được vai trò này" /></RolesLayout>;

  const editing = search.mode === "edit" && abilities.manage && role.data.role.kind !== "LOCKED";
  return editing
    ? <RoleEditor catalog={catalog.data} detail={role.data} key={selectedId} list={list} />
    : <RoleView actions={createButton} catalog={catalog.data} detail={role.data} key={selectedId} list={list} roles={roles.data} />;
}
