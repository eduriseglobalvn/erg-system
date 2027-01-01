import { nameInitials } from "@/domain/formatters/format-initials";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";

/** Display name, initials and email for the phone headers (same fallbacks as the shell). */
export function useMobileUser() {
  const { account } = useAuthSession("lms");
  const name = account?.fullName || account?.email?.split("@")[0] || "Nhân viên IT";
  return { name, initials: nameInitials(name) || "IT", email: account?.email ?? "" };
}
