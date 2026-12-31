export type AccessPortal = "ADMIN" | "TEACHER" | "AMS";

/** What the server says the signed-in person may open and press (`iam.meAccess`). */
export type MyAccess = {
  permissions: string[];
  /** Codes of the screens that open. */
  screens: string[];
  /** Button codes the person may use, per screen code. */
  buttons: Record<string, string[]>;
  /** Charts and KPI cards the person may see. */
  widgets: string[];
  routes: {
    allowed: Array<{ code: string; portal: AccessPortal; path: string }>;
    /** Every path the server decides about; other paths stay with ROUTE_PERMISSION_MATRIX. */
    known: string[];
  };
};

const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Null for any other shape (an older server, a stubbed network): the caller then keeps the client matrix. */
export function parseMyAccess(value: unknown): MyAccess | null {
  if (!isRecord(value) || !isRecord(value.routes) || !isRecord(value.buttons)) return null;
  const { allowed, known } = value.routes;
  if (!isStrings(value.permissions) || !isStrings(value.screens) || !isStrings(value.widgets) || !isStrings(known) || !Array.isArray(allowed)) return null;
  if (!allowed.every((route) => isRecord(route) && typeof route.path === "string" && typeof route.portal === "string")) return null;
  if (!Object.values(value.buttons).every(isStrings)) return null;
  return value as MyAccess;
}
