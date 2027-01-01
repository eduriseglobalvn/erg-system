import { actionRef, type CatalogIndex } from "@/features/iam/lib/role-draft";
import type { AccessCatalog, AccessScreen, ActionRef } from "@/features/iam/types/iam-types";

const unique = (labels: string[]) => [...new Set(labels)];

/** "«Trường · Xem» hoặc «Trường · Sửa» và «Lớp · Xem»": one of each group is needed. */
export const requirementText = (groups: string[][], index: CatalogIndex) =>
  unique(groups.map((names) => unique(names.map(index.permissionLabel)).map((label) => `«${label}»`).join(" hoặc "))).join(" và ");

/** Permissions behind a set of switches. */
export function permissionsOf(catalog: AccessCatalog, refs: ReadonlySet<ActionRef>): Set<string> {
  return new Set(catalog.products.flatMap((product) => product.resources.flatMap((resource) =>
    resource.actions.filter((action) => refs.has(actionRef(resource.code, action.code))).flatMap((action) => action.permissions))));
}

/** The right to enter a portal. The API says it "comes on top" of `requires` but does not name it; the server names it after the portal. */
const gateOf = (screen: AccessScreen) => `${screen.portal.toLowerCase()}.workspace.access`;

export type ShortScreens = { need: string; screens: AccessScreen[] };

/**
 * What a set of permissions opens, and the screens it turned on but that are one switch short, grouped by that switch.
 * A portal the role never enters is not a shortage while it enters another one.
 */
export function screenReach(screens: AccessScreen[], held: ReadonlySet<string>, index: CatalogIndex) {
  const holds = (names: string[]) => names.some((name) => held.has(name));
  const open: AccessScreen[] = [];
  const short = new Map<string, AccessScreen[]>();
  const entersAny = screens.some((screen) => held.has(gateOf(screen)));
  for (const screen of screens) {
    const entered = held.has(gateOf(screen));
    const missing = [...(entered ? [] : [[gateOf(screen)]]), ...screen.requires.filter((names) => !holds(names))];
    if (!missing.length) open.push(screen);
    else if (missing.length === 1 && holds(screen.open) && (entered || !entersAny)) {
      const need = index.permissionLabel(missing[0].find(index.hasSwitch) ?? missing[0][0]);
      short.set(need, [...(short.get(need) ?? []), screen]);
    }
  }
  return { open, short: [...short].map(([need, found]): ShortScreens => ({ need, screens: found })) };
}
