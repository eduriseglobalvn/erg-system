import { Outlet } from "@tanstack/react-router";

import ErgPortalLayout from "@/components/portal/ErgPortalLayout";
import { useAmsShellModel } from "@/features/ams/components/use-ams-shell-model";

/** Desktop shell for /ams: sidebar from the design, phone dock below `md` (admin pattern, not LmsMobileShell). */
export default function AmsShell() {
  const { menuGroups, mobileDock, portalInfo } = useAmsShellModel();
  return (
    <ErgPortalLayout hideHeaderIdentity menuGroups={menuGroups} mobileDock={mobileDock} portalInfo={portalInfo}>
      <Outlet />
    </ErgPortalLayout>
  );
}
