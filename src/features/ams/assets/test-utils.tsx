import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";

import type { AmsAccess } from "@/features/ams/hooks/use-ams-access";

export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

/** A full `useAmsAccess()` answer: `money` for the price names, `manage` for every name that changes something. */
export function amsAccessStub({ manage = true, money = true, readRoles = true }: { manage?: boolean; money?: boolean; readRoles?: boolean } = {}): AmsAccess {
  return {
    canOpen: () => true,
    canSeeCost: money,
    canEditCost: money && manage,
    canSeeTotals: money,
    canManageAssets: manage,
    canDeleteAssets: manage,
    canManageSites: manage,
    canDeleteSites: manage,
    canManageContracts: manage,
    canDeleteContracts: manage,
    canManageSettings: manage,
    canManageLots: manage,
    canManageLabels: manage,
    canManageMovements: manage,
    canReportIncident: manage,
    canResolveIncident: manage,
    canRunAudit: manage,
    canExportAssets: money,
    canCloseDepreciation: money,
    canReadRoles: readRoles,
  };
}
