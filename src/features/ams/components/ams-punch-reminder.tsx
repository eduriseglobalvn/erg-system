import { useLocation, useNavigate } from "@tanstack/react-router";

import type { useAmsShellModel } from "@/features/ams/components/use-ams-shell-model";
import { PunchReminderDialog } from "@/features/timekeeping/components/punch/punch-reminder-dialog";

/** The punch popup for both AMS frames; only for someone whose menu has Chấm công. */
export function AmsPunchReminder({ menuGroups }: { menuGroups: ReturnType<typeof useAmsShellModel>["menuGroups"] }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <PunchReminderDialog
      enabled={menuGroups.some((group) => group.items.some((entry) => entry.id === "ams-timekeeping"))}
      pathname={pathname}
      onOpen={(hash) => void navigate({ href: `/ams/timekeeping${hash}` })}
    />
  );
}
