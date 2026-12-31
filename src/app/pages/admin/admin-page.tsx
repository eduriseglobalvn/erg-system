import { lazy, Suspense } from "react";

import { SupportPopup } from "@/features/elearning/chat/components/support-popup";
import { AdminErgPortalShell, AdminPortalShell } from "@/features/lcms";
import { adminPath } from "@/platform/workspaces/workspace-paths";

// Lazy: the popup and its dialog stay out of what the admin portal loads first.
const AdminPunchReminder = lazy(() => import("@/features/lcms/admin-punch-reminder"));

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
