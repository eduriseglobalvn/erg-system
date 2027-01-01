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

const ROOT_WORKSPACE_PATHS = new Set([
  "/",
  "/admin",
  "/teacher",
  "/teacher/home",
  "/student",
  "/crm",
  // The device portal's dashboard: every other AMS page starts with it and has an entry of its own.
  "/ams",
]);

/** Pages without a menu entry of their own light the entry they belong to. */
const MENU_PATH_OF_PAGE: Record<string, string> = {
  "/teacher": "/teacher/home",
  "/teacher/dashboard": "/teacher/home",
  "/teacher/xp-detail": "/teacher/leaderboard?view=detail",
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

/** The menu path of the current page: a tab with an entry of its own ("/leaderboard?view=pet") lights that entry, not the page's. */
export function currentMenuPath(groups: readonly { items: readonly MenuItem[] }[], pathname: string, search: string | undefined) {
  const view = new URLSearchParams(search).get("view");
  const tab = `${pathname}?view=${view}`;
  const has = (items: readonly MenuItem[]): boolean => items.some((item) => item.path === tab || has(item.children ?? []));
  return view && groups.some((group) => has(group.items)) ? tab : pathname;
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

const OPEN_SECTIONS_KEY = "erg-nav-open";

/** Ids of the menu sections this browser's user left open. */
export function readOpenSections(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(OPEN_SECTIONS_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function rememberSection(id: string, open: boolean) {
  const others = readOpenSections().filter((item) => item !== id);
  try {
    localStorage.setItem(OPEN_SECTIONS_KEY, JSON.stringify(open ? [...others, id] : others));
  } catch {
    // Storage blocked: the section is folded again on the next page load.
  }
}
