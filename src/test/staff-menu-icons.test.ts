import { expect, it } from "vitest";

import { NEW_YEAR_LABELS } from "@/components/seasonal/new-year/shared/icon-labels";
import { noelMobileIcon } from "@/components/seasonal/noel-menu-icons";
import { ADMIN_MENU_GROUPS } from "@/features/lcms/admin-content/admin-content-menu";
import { LMS_MENU_GROUPS } from "@/features/lms/components/lms-teacher-shell-config";

it.each([["teacher", LMS_MENU_GROUPS], ["admin", ADMIN_MENU_GROUPS]])("gives every row of the %s menu an icon, on ordinary days and in each season", (_, groups) => {
  for (const item of groups.flatMap((group) => group.items)) {
    expect(item.tone, item.label).toBeTruthy();
    for (const row of [item, ...(item.children ?? [])]) {
      expect(row.icon, row.label).toBeTruthy();
      expect(noelMobileIcon(row.label), row.label).toBeTruthy();
      expect(NEW_YEAR_LABELS[row.label], row.label).toBeTruthy();
    }
  }
});
