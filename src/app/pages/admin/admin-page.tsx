import { lazy, Suspense, type ComponentType } from "react";

import { softImport } from "@/domain/seasonal/new-year-season";
import { SupportPopup } from "@/features/elearning/chat/components/support-popup";
import { AdminErgPortalShell, AdminPortalShell } from "@/features/lcms";
import { adminPath } from "@/platform/workspaces/workspace-paths";

// Lazy: the popup and its dialog stay out of what the admin portal loads first. A chunk that fails to load
// costs only the popup: no page reload (softImport) and no route error.
const AdminPunchReminder = lazy<ComponentType>(() =>
  softImport(() => import("@/features/lcms/admin-punch-reminder")).catch(() => ({ default: () => null })));

/** Canonical Admin workspace entry. */
export function AdminPage() {
  const Shell = AdminErgPortalShell ?? AdminPortalShell;
  return (
    <>
      <Shell />
      <SupportPopup fullPagePath={adminPath("/support")} />
      <Suspense fallback={null}>
        <AdminPunchReminder />
      </Suspense>
    </>
  );
}

export default AdminPage;
