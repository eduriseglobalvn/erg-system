import { SupportPopup } from "@/features/elearning/chat/components/support-popup";
import { AdminErgPortalShell, AdminPortalShell } from "@/features/lcms";
import { adminPath } from "@/platform/workspaces/workspace-paths";

/** Canonical Admin workspace entry. */
export function AdminPage() {
  const Shell = AdminErgPortalShell ?? AdminPortalShell;
  return (
    <>
      <Shell />
      <SupportPopup fullPagePath={adminPath("/support")} />
    </>
  );
}

export default AdminPage;
