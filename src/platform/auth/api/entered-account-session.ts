import { authApi } from "@/platform/auth/api/auth-api";
import { saveServerAuthSession } from "@/platform/auth/api/auth-storage";
import { beginEnteredAccount, endPreviewStudent, readPreviewStudentState } from "@/platform/auth/api/auth-token-storage";

/**
 * "Vào hộ tài khoản": this tab becomes the other account. The administrator's own sign-in stays stored underneath; the
 * call runs on it because any running entry or student preview is ended first.
 */
export async function enterAccount(userId: string, name: string, reason: string) {
  endPreviewStudent();
  const result = await authApi.enterAccount(userId, reason);
  beginEnteredAccount(name, window.location.pathname + window.location.search);
  saveServerAuthSession(result, false, "lms");
  window.location.assign("/");
}

/** Leave the other account: its session ends on the server and the tab is the administrator again. */
export async function leaveAccount() {
  const returnTo = readPreviewStudentState()?.entered?.returnTo ?? "/";
  // The server session ends on a best effort: it also ends by itself, and the tab must always get back.
  await authApi.leaveAccount().catch(() => undefined);
  endPreviewStudent();
  window.location.assign(returnTo);
}
