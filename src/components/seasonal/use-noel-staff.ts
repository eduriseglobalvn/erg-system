import { isStaffPath } from "@/domain/seasonal/noel-season";
import { useNoelPhase } from "@/themes/use-noel-phase";

/** Whether this staff page is decorated: the one rule for the sidebar, the avatar, the phone dock and its sheet. */
export function useNoelStaff(pathname = window.location.pathname) {
  const phase = useNoelPhase();
  return phase !== null && isStaffPath(pathname);
}
