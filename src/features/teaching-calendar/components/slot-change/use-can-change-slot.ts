import { isChangeable } from "@/features/teaching-calendar/domain/slot-change-model";
import { useMyAccess } from "@/platform/auth/access/my-access";

/** Whether the viewer may move or re-staff a period: a published one needs `configure`, a draft (or an empty cell) needs `edit`. */
export function useCanChangeSlot() {
  const { canButton } = useMyAccess();
  return (event?: { status?: string | null } | null) =>
    canButton("admin.schedule", event && isChangeable({ status: event.status ?? "" }) ? "configure" : "edit");
}
