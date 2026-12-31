/* Who may use the season preview. Loaded with it, only for a URL that carries its params or params parked in sessionStorage. */
import { startSeasonPreview } from "@/domain/seasonal/season-preview-url";
import { isBffAuthEnabled } from "@/lib/api-client";
import { AUTH_ACCOUNT_CHANGED_EVENT } from "@/platform/auth/api/auth-storage";
import { AUTH_SESSION_STORAGE_CHANGED_EVENT, readStoredAuthIdentity, readStoredAuthSession } from "@/platform/auth/api/auth-token-storage";
import { hasAdminLikeClaims } from "@/platform/auth/permissions/admin-like";

// Read the sign-in under "Xem như học sinh", not the test student.
const OWN_SIGN_IN = true;

// A super admin holds only "*". Not in hasAdminLikeClaims: that one also picks the landing page.
const isAdmin = (permissions?: readonly string[] | null) => permissions?.includes("*") === true || hasAdminLikeClaims(permissions);

/** Nobody signed in, or an admin (also while viewing as a student). */
function mayPreview() {
  // Cookie sign-in keeps no session in storage, so "nobody" cannot be told apart: no preview.
  if (isBffAuthEnabled()) return false;
  // The second read of each pair is a remembered or expired sign-in that still has to be refreshed.
  // Staff first: a student signed in or remembered in the same browser must not lock an admin out.
  const staff = [readStoredAuthSession("admin", OWN_SIGN_IN), readStoredAuthIdentity("admin", OWN_SIGN_IN)];
  if (staff.some((signIn) => isAdmin(signIn?.permissions))) return true;
  const session = readStoredAuthSession("elearning", OWN_SIGN_IN) ?? readStoredAuthIdentity("elearning", OWN_SIGN_IN);
  return !session || isAdmin(session.permissions);
}

export function startAccountSeasonPreview() {
  const update = startSeasonPreview(mayPreview);
  window.addEventListener(AUTH_SESSION_STORAGE_CHANGED_EVENT, update);
  window.addEventListener(AUTH_ACCOUNT_CHANGED_EVENT, update);
  return () => {
    window.removeEventListener(AUTH_SESSION_STORAGE_CHANGED_EVENT, update);
    window.removeEventListener(AUTH_ACCOUNT_CHANGED_EVENT, update);
  };
}
