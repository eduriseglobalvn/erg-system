import { getAdaptiveLoadingPolicy } from "@/lib/network-quality";
import { canonicalWorkspaceForPath, type CanonicalLmsWorkspace } from "@/platform/workspaces/workspace-route";

/**
 * The code of the home a sign-in leads to is fetched while the person is still typing on the sign-in page, and the
 * student home's first requests leave with the sign-in answer. Measured on a phone four times slower than a laptop,
 * the home used to wait about 0.3 s for its files after the password was accepted, before it could start at all.
 */
const HOME_HINT_KEY = "erg.home-hint";
const WARM_AFTER_MS = 1_200;

const studentRequests = () => import("@/features/elearning/student-dashboard/api/student-home-prefetch");

/** The same imports as the routes use, so the browser keeps one copy. Exported for the tests, which replace them. */
export const homeLoaders = {
  STUDENT: (): Promise<unknown> => Promise.all([import("@/app/pages/student/student-page"), studentRequests()]),
  TEACHER: (): Promise<unknown> => Promise.all([import("@/app/pages/teacher/teacher-page"), import("@/features/lms/components/lms-teacher-route-pages")]),
  ADMIN: (): Promise<unknown> => Promise.all([import("@/app/pages/admin/admin-page"), import("@/features/lcms/admin-route-pages")]),
  studentRequests,
};

function readHint(): CanonicalLmsWorkspace | undefined {
  try {
    const hint = window.localStorage.getItem(HOME_HINT_KEY);
    return hint === "STUDENT" || hint === "TEACHER" || hint === "ADMIN" ? hint : undefined;
  } catch {
    return undefined;
  }
}

function warm(home: CanonicalLmsWorkspace | undefined) {
  // A failed fetch here is not an error: the route asks again when it needs the code.
  return homeLoaders[home ?? "STUDENT"]().catch(() => undefined);
}

/**
 * On the sign-in page, once it has settled: fetch the home this device signed in to last time. A device that never
 * signed in gets the student home, which is what most sign-ins lead to and what the slowest devices open.
 * Not on a saving or slow connection. Returns the cancel function.
 */
export function warmLikelyHome(redirect: string | null): () => void {
  if (!getAdaptiveLoadingPolicy().prefetchNonEssential) return () => undefined;
  const asked = redirect ? canonicalWorkspaceForPath(redirect.split(/[?#]/, 1)[0]) : undefined;
  const timer = window.setTimeout(() => void warm(asked ?? readHint()), WARM_AFTER_MS);
  return () => window.clearTimeout(timer);
}

/** The password was accepted and `path` is where the person goes: remember the home, and start it now rather than at the route. */
export function startHomeAfterSignIn(path: string) {
  const home = canonicalWorkspaceForPath(path.split(/[?#]/, 1)[0]);
  if (!home) return;
  try {
    window.localStorage.setItem(HOME_HINT_KEY, home);
  } catch {
    // Private mode: the next sign-in page falls back to the default home.
  }
  void warm(home);
  if (home !== "STUDENT") return;
  void homeLoaders.studentRequests().then((prefetch) => prefetch.startStudentHomeRequests()).catch(() => undefined);
}
