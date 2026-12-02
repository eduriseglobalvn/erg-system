import { nameInitials } from "@/domain/formatters/format-initials";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";

const ROLE_LABEL = { admin: "Quản trị AMS", manager: "Quản lý", it_staff: "Nhân viên IT" } as const;

/** Display name, initials and role label for the phone headers (same fallbacks as the shell). */
export function useMobileUser() {
  const { account } = useAuthSession("lms");
  const { role } = useAmsAccess();
  const name = account?.fullName || account?.email?.split("@")[0] || "Nhân viên IT";
  return { name, initials: nameInitials(name) || "IT", roleLabel: ROLE_LABEL[role] };
}
