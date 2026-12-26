import { useMemo, type ComponentProps } from "react";

import { AllFunctionsSheet } from "@/components/portal/all-functions-sheet";
import { filterAdminMenuGroups } from "@/features/lcms/admin-mobile-dock-config";

type Props = Omit<ComponentProps<typeof AllFunctionsSheet>, "account"> & {
  account?: { email: string; name: string };
  canAccess: (path: string) => boolean;
};

/** The admin's "Tất cả chức năng": the shared sheet, cut to what the admin role may open. */
export function AdminAllFunctionsSheet({ account, canAccess, menuGroups, ...sheet }: Props) {
  const groups = useMemo(() => filterAdminMenuGroups(menuGroups, canAccess), [canAccess, menuGroups]);
  return <AllFunctionsSheet account={account ? { ...account, badge: "Admin LMS" } : undefined} menuGroups={groups} {...sheet} />;
}
