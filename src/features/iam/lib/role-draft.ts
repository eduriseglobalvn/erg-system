import type { AccessCatalog, ActionLabel, ActionRef, RoleDetail, RoleProduct } from "@/features/iam/types/iam-types";

export const actionRef = (resourceCode: string, actionCode: string): ActionRef => `${resourceCode}:${actionCode}`;

type PickAction = (action: RoleProduct["resources"][number]["actions"][number]) => boolean;

function collect(products: RoleProduct[], pick: PickAction): Set<ActionRef> {
  return new Set(products.flatMap((product) => product.resources.flatMap((resource) =>
    resource.actions.filter(pick).map((action) => actionRef(resource.code, action.code)))));
}

export const enabledRefs = (products: RoleProduct[]) => collect(products, (action) => action.enabled);
export const defaultRefs = (products: RoleProduct[]) => collect(products, (action) => action.defaultEnabled);
export const lockedRefs = (products: RoleProduct[]) => collect(products, (action) => action.locked);

/** What a role is compared with (orange rings): its defaults; a custom role made from blank has none to compare with. */
export function comparisonRefs(detail: RoleDetail): Set<ActionRef> | undefined {
  const defaults = defaultRefs(detail.products);
  return detail.role.kind === "CUSTOM" && defaults.size === 0 ? undefined : defaults;
}

/** The body the API takes; sorted, so the same switches always give the same request and cache key. */
export const sortedRefs = (refs: ReadonlySet<ActionRef>) => [...refs].sort();

export function toggleRef(refs: ReadonlySet<ActionRef>, ref: ActionRef): Set<ActionRef> {
  const next = new Set(refs);
  if (!next.delete(ref)) next.add(ref);
  return next;
}

export function diffRefs(before: ReadonlySet<ActionRef>, after: ReadonlySet<ActionRef>) {
  return { added: sortedRefs(after).filter((ref) => !before.has(ref)), removed: sortedRefs(before).filter((ref) => !after.has(ref)) };
}

/** Puts one person's unsaved switches on top of a newer version of the same role. */
export function rebaseRefs(oldBase: ReadonlySet<ActionRef>, draft: ReadonlySet<ActionRef>, newBase: ReadonlySet<ActionRef>): Set<ActionRef> {
  const { added, removed } = diffRefs(oldBase, draft);
  const next = new Set(newBase);
  added.forEach((ref) => next.add(ref));
  removed.forEach((ref) => next.delete(ref));
  return next;
}

/** Every switch of the catalog, all off: the starting point of a role made from blank. */
export function blankProducts(catalog: AccessCatalog): RoleProduct[] {
  return catalog.products.map((product) => ({
    code: product.code,
    enabledActions: 0,
    label: product.label,
    resources: product.resources.map((resource) => ({
      actions: resource.actions.map((action) => ({ code: action.code, defaultEnabled: false, enabled: false, label: action.label, locked: false })),
      code: resource.code,
      label: resource.label,
    })),
    totalActions: product.resources.reduce((total, resource) => total + resource.actions.length, 0),
  }));
}

/** `ref` -> "Điểm · Chốt", plus the refs that touch money. */
export function indexCatalog(catalog?: AccessCatalog) {
  const labels = new Map<ActionRef, string>();
  const money = new Set<ActionRef>();
  const permissions = new Map<string, string>();
  for (const product of catalog?.products ?? []) {
    for (const resource of product.resources) {
      for (const action of resource.actions) {
        const ref = actionRef(resource.code, action.code);
        const label = `${resource.label} · ${action.label}`;
        labels.set(ref, label);
        if (action.dataClass === "MONEY") money.add(ref);
        for (const permission of action.permissions) if (!permissions.has(permission)) permissions.set(permission, label);
      }
    }
  }
  return {
    actionCount: labels.size,
    labelOf: (ref: ActionRef) => labels.get(ref) ?? ref,
    /** Whether a switch gives this permission. */
    hasSwitch: (permission: string) => permissions.has(permission),
    money,
    /** The switch behind a permission name; the raw name when no switch covers it. */
    permissionLabel: (permission: string) => permissions.get(permission) ?? permission,
  };
}
export type CatalogIndex = ReturnType<typeof indexCatalog>;

export const labelRefs = (refs: ActionRef[], index: CatalogIndex): ActionLabel[] => refs.map((ref) => ({ label: index.labelOf(ref), ref }));
