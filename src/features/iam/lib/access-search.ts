export const ACCESS_TABS = ["overview", "members", "groups", "roles", "permissions", "screens"] as const;
export type AccessTab = (typeof ACCESS_TABS)[number];
/** URL state of the console: open tab, the picked row (`id`), role editing (`mode`) and what a member list is filtered by (a role, days without signing in). */
export type AccessSearch = { tab?: AccessTab; id?: string; mode?: "edit" | "new"; role?: string; dormantDays?: number };

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : typeof value === "number" ? String(value) : undefined);

export function validateAccessSearch(search: Record<string, unknown>): AccessSearch {
  const tab = ACCESS_TABS.find((item) => item === search.tab);
  const mode = search.mode === "edit" || search.mode === "new" ? search.mode : undefined;
  const id = text(search.id);
  const role = text(search.role);
  const dormantDays = Number(search.dormantDays);
  return { ...(tab ? { tab } : {}), ...(id ? { id } : {}), ...(mode ? { mode } : {}), ...(role ? { role } : {}), ...(Number.isInteger(dormantDays) && dormantDays > 0 ? { dormantDays } : {}) };
}
