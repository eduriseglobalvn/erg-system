import { useMemo } from "react";

import { useMyAccess } from "@/platform/auth/access/my-access";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";

/** What the signed-in person may do in the asset portal. Only hides things: the API checks every call again. */
export interface AmsAccess {
  canOpen: (path: string) => boolean;
  /** Purchase price, book value and monthly fee of each item. */
  canSeeCost: boolean;
  canEditCost: boolean;
  /** Money totals on the dashboard and the school pages. */
  canSeeTotals: boolean;
  canManageAssets: boolean;
  /** Purchase lots and machines already in use. */
  canManageLots: boolean;
  canManageLabels: boolean;
  canManageMovements: boolean;
  canReportIncident: boolean;
  canResolveIncident: boolean;
  canRunAudit: boolean;
  canExportAssets: boolean;
  canCloseDepreciation: boolean;
  canExportDepreciation: boolean;
  canReadRoles: boolean;
}

/**
 * One permission per action. The older wide name beside it counts while the server's access answer is missing;
 * with the answer a holder of the wide name also holds every name it stands for.
 */
export function useAmsAccess(): AmsAccess {
  const { session } = useAuthSession("lms");
  const access = useMyAccess(session);
  return useMemo(() => {
    const any = (...permissions: string[]) => permissions.some(access.can);
    return {
      canOpen: access.canOpen,
      canSeeCost: any("ams.cost.read", "ams.finance"),
      canEditCost: any("ams.cost.edit", "ams.finance"),
      canSeeTotals: any("ams.chart.cost", "ams.cost.read", "ams.finance"),
      canManageAssets: any("ams.asset.manage", "ams.manage"),
      canManageLots: any("ams.lot.manage", "ams.manage"),
      canManageLabels: any("ams.label.manage", "ams.manage"),
      canManageMovements: any("ams.movement.manage", "ams.manage"),
      canReportIncident: any("ams.incident.report", "ams.manage"),
      canResolveIncident: any("ams.incident.resolve", "ams.manage"),
      canRunAudit: any("ams.inventory.run", "ams.manage"),
      canExportAssets: any("ams.asset.export"),
      canCloseDepreciation: any("ams.depreciation.close", "ams.finance"),
      canExportDepreciation: any("ams.depreciation.export", "ams.admin"),
      canReadRoles: access.canOpen("/admin/access"),
    };
  }, [access]);
}
