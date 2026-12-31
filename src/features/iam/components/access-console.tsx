import { useMemo } from "react";

import { AccessConsoleContext, type AccessConsoleModel } from "@/features/iam/components/access-console-context";
import { CatalogTab } from "@/features/iam/components/catalog/catalog-tab";
import { GroupsTab } from "@/features/iam/components/groups/groups-tab";
import { MembersTab } from "@/features/iam/components/members/members-tab";
import { OverviewTab } from "@/features/iam/components/overview/overview-tab";
import { RolesTab } from "@/features/iam/components/roles/roles-tab";
import { ScreensTab } from "@/features/iam/components/screens/screens-tab";
import type { AccessTab } from "@/features/iam/lib/access-search";
import { getIamAbilities } from "@/features/iam/lib/iam-session";

const TABS: Record<AccessTab, () => React.ReactNode> = {
  groups: GroupsTab,
  members: MembersTab,
  overview: OverviewTab,
  permissions: CatalogTab,
  roles: RolesTab,
  screens: ScreensTab,
};

type AccessConsoleProps = Omit<AccessConsoleModel, "abilities">;

/** "Quản lý truy cập": who may do what, where. Knows nothing of the router; the page passes the URL state in. */
export function AccessConsole({ go, openAuditLog, search, setDirty }: AccessConsoleProps) {
  // Read on each render: a 403 refreshes the session, and the buttons must follow it.
  const { assign, everything, manage, readAudit } = getIamAbilities();
  const model = useMemo(
    () => ({ abilities: { assign, everything, manage, readAudit }, go, openAuditLog, search, setDirty }),
    [assign, everything, go, manage, openAuditLog, readAudit, search, setDirty],
  );
  const Tab = TABS[search.tab ?? "overview"];
  return <AccessConsoleContext.Provider value={model}><Tab /></AccessConsoleContext.Provider>;
}
