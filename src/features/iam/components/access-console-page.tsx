import { useBlocker, useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useMemo, useRef } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { AccessConsole } from "@/features/iam/components/access-console";
import { validateAccessSearch, type AccessSearch } from "@/features/iam/lib/access-search";
import { adminPath } from "@/platform/workspaces/workspace-paths";

const ACCESS_PATH = adminPath("/access");

const hrefOf = (search: AccessSearch) => {
  const query = new URLSearchParams(Object.entries(search).map(([key, value]) => [key, String(value)])).toString();
  return query ? `${ACCESS_PATH}?${query}` : ACCESS_PATH;
};

/** Still filling in the same new role: only the role it starts from changed, and the form keeps what was typed. */
const staysInNewRole = (next: { pathname: string; search: unknown }) =>
  next.pathname === ACCESS_PATH && validateAccessSearch(next.search as Record<string, unknown>).mode === "new";

/** Route component of /admin/access: URL state in, and a question before unsaved role edits are lost. */
export function AccessConsolePage() {
  const navigate = useNavigate();
  const raw = useSearch({ strict: false }) as Record<string, unknown>;
  const { dormantDays, id, mode, role, tab } = validateAccessSearch(raw);
  const search = useMemo<AccessSearch>(() => validateAccessSearch({ dormantDays, id, mode, role, tab }), [dormantDays, id, mode, role, tab]);
  // A ref, not state: saving clears it and navigates in the same tick.
  const dirty = useRef(false);
  const setDirty = useCallback((next: boolean) => { dirty.current = next; }, []);
  const go = useCallback((next: AccessSearch) => void navigate({ href: hrefOf(next) }), [navigate]);
  const openAuditLog = useCallback(() => void navigate({ href: adminPath("/settings/audit-log") }), [navigate]);
  const blocker = useBlocker({
    enableBeforeUnload: () => dirty.current,
    shouldBlockFn: ({ next }) => dirty.current && !(mode === "new" && staysInNewRole(next)),
    withResolver: true,
  });

  return (
    <>
      <AccessConsole go={go} openAuditLog={openAuditLog} search={search} setDirty={setDirty} />
      <ErgConfirmDialog
        cancelLabel="Ở lại"
        confirmLabel="Bỏ thay đổi"
        description="Các công tắc đã đổi mà chưa lưu sẽ mất."
        destructive
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
        open={blocker.status === "blocked"}
        title="Bỏ thay đổi chưa lưu?"
      />
    </>
  );
}
