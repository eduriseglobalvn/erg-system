import type { MenuItem } from "./ErgPortalLayout";

export function normalizedLabel(label: string) {
  return label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Hint beside the search box: ⌘K on Apple devices, Ctrl K elsewhere. */
export const SEARCH_SHORTCUT_LABEL = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";

export function isReportMenu(label: string) {
  return normalizedLabel(label).includes("bao cao");
}

export function isStudentLabel(label: string) {
  return normalizedLabel(label).includes("hoc vien");
}

const ROOT_WORKSPACE_PATHS = new Set([
  "/",
  "/admin",
  "/teacher",
  "/teacher/home",
  "/student",
  "/crm",
]);

/** Pages without a menu entry of their own light the entry they belong to. */
const MENU_PATH_OF_PAGE: Record<string, string> = {
  "/teacher": "/teacher/home",
  "/teacher/dashboard": "/teacher/home",
  "/teacher/xp-detail": "/teacher/leaderboard",
  "/teacher/homework/progress": "/teacher/homework",
  "/admin/content/quiz-editor": "/admin/content/quiz-bank",
};

export function pathMatches(
  path: string | undefined,
  currentPath: string,
  allowPrefix = false,
) {
  if (!path) return false;
  const normalizedPath = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  const normalizedCurrent =
    currentPath.length > 1 && currentPath.endsWith("/")
      ? currentPath.slice(0, -1)
      : currentPath;

  if (normalizedPath === normalizedCurrent || normalizedPath === MENU_PATH_OF_PAGE[normalizedCurrent]) return true;
  if (!allowPrefix || ROOT_WORKSPACE_PATHS.has(normalizedPath)) return false;
  return normalizedCurrent.startsWith(`${normalizedPath}/`);
}

export function isChildBranchActive(item: MenuItem, currentPath: string) {
  return Boolean(
    item.children?.some((child) => {
      return (
        pathMatches(child.path, currentPath, false) ||
        child.children?.some((grandChild) => {
          return pathMatches(grandChild.path, currentPath, false);
        })
      );
    }),
  );
}
