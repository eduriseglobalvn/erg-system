/** Shapes of the access console API (`API_ENDPOINTS.iam`). Every role, label and permission on screen comes from these responses. */

export type ScopeType = "TENANT" | "CENTER" | "SCHOOL" | "CLASS";
export type RoleKind = "LOCKED" | "BUILT_IN" | "CUSTOM";
export type DataClass = "NORMAL" | "MONEY" | "PERSONAL";
export type PrincipalType = "USER" | "GROUP";
export type GrantStatus = "ACTIVE" | "EXPIRED" | "REVOKED";
export type ReviewSeverity = "INFO" | "WARN" | "RISK";
/** `<resource code>:<action code>`, e.g. `lms.grade:view`. */
export type ActionRef = string;

export type CatalogAction = { code: string; label: string; permissions: string[]; dataClass?: DataClass };
export type CatalogResource = { code: string; label: string; actions: CatalogAction[] };
export type CatalogProduct = { code: string; label: string; resources: CatalogResource[] };
export type ScopeTypeOption = { code: ScopeType; label: string };
export type AccessCatalog = { products: CatalogProduct[]; scopeTypes: ScopeTypeOption[] };

export type RoleSummary = {
  id: string;
  code: string;
  label: string;
  position?: string | null;
  description?: string | null;
  kind: RoleKind;
  status?: string;
  scopeTypes: ScopeType[];
  exclusive: boolean;
  enabledActions: number;
  totalActions: number;
  holders: number;
  adjusted: number;
  version: number;
  updatedAt: string | null;
  externalAllowed: boolean;
  /** Id of the role a custom role was started from. The backend sends it; the written contract does not list it. */
  basedOn?: string | null;
};

export type RoleAction = { code: string; label: string; enabled: boolean; defaultEnabled: boolean; locked: boolean };
export type RoleResource = { code: string; label: string; actions: RoleAction[] };
export type RoleProduct = { code: string; label: string; enabledActions: number; totalActions: number; resources: RoleResource[] };
export type RoleDetail = { role: RoleSummary; canDo: string[]; cannotDo: string[]; products: RoleProduct[]; otherPermissions: string[] };

export type CreateRoleInput = { label: string; description?: string; basedOn?: string; scopeTypes: ScopeType[]; actions: ActionRef[] };
export type UpdateRoleInput = { label?: string; description?: string; scopeTypes?: ScopeType[]; actions: ActionRef[]; version: number };
export type ActionLabel = { ref: ActionRef; label: string };
export type RolePreview = { added: ActionLabel[]; removed: ActionLabel[]; affectedUsers: number; screensGained: string[]; screensLost: string[] };

export type Grant = {
  id: string;
  principalType: PrincipalType;
  principalId: string;
  principalName: string;
  roleId: string;
  roleLabel: string;
  roleKind: RoleKind;
  scopeType: ScopeType;
  scopeId: string | null;
  scopeLabel: string;
  expiresAt: string | null;
  grantedBy: string | null;
  grantedByName: string | null;
  grantedAt: string | null;
  source: "DIRECT" | "GROUP";
  viaGroupId: string | null;
  viaGroupName: string | null;
  status: GrantStatus;
  reason: string | null;
};
export type CreateGrantInput = {
  principalType: PrincipalType;
  principalId: string;
  roleId: string;
  scopeType: ScopeType;
  scopeId?: string;
  expiresAt?: string;
  reason?: string;
  confirmExternalWrite?: boolean;
};
export type GrantFilters = { principalType?: PrincipalType; principalId?: string; roleId?: string; status?: GrantStatus; expiringWithinDays?: number; page?: number; size?: number };

export type Member = {
  userId: string;
  fullName: string;
  email: string;
  accountType: string;
  external: boolean;
  status: string;
  lastLoginAt: string | null;
  grants: Grant[];
};
export type MemberDetail = Member & {
  products: Array<{ code: string; label: string; enabledActions: number; totalActions: number }>;
  screens: Array<{ code: string; label: string; portalLabel: string }>;
};
export type MemberFilters = { query?: string; roleId?: string; scopeType?: ScopeType; scopeId?: string; external?: boolean; dormantDays?: number; page?: number; size?: number };
export type Page<T> = { items: T[]; page: number; size: number; total: number };

export type GroupSummary = { id: string; name: string; description: string | null; memberCount: number; grants: Grant[] };
export type GroupMember = { userId: string; fullName: string; email: string; external?: boolean };
export type GroupDetail = { id: string; name: string; description: string | null; members: GroupMember[]; grants: Grant[] };
export type GroupInput = { name: string; description?: string };

export type ScopeOption = { id: string; type: ScopeType; label: string; parentLabel: string | null };
export type ScopeFilters = { type: ScopeType; query?: string; parentId?: string };

type ScreenItem = { code: string; label: string; permission: string; roles: string[] };
/** `also`: permissions the click needs besides `permission`; usually empty. */
export type ScreenButton = ScreenItem & { also: string[] };
export type ScreenWidget = ScreenItem & { dataClass: DataClass };
export type AccessScreen = {
  portal: string;
  portalLabel: string;
  group: string;
  code: string;
  label: string;
  path: string;
  open: string[];
  /** One name of each list must be held, `open` being the first; the right to enter the portal comes on top. */
  requires: string[][];
  roles: string[];
  buttons: ScreenButton[];
  widgets: ScreenWidget[];
};

export type ExplainInput = { userId: string; action: ActionRef; scopeType?: ScopeType; scopeId?: string };
export type ExplainResult = {
  allowed: boolean;
  reasons: Array<{ grantId: string; roleLabel: string; scopeLabel: string; source: "DIRECT" | "GROUP"; viaGroupName: string | null }>;
  missing: string[];
};

export type ReviewItem = { code: string; severity: ReviewSeverity; title: string; detail: string; count: number };
export type AccessOverview = {
  members: number;
  groups: number;
  roles: { total: number; locked: number; builtIn: number; custom: number };
  grants: { total: number; withExpiry: number; expiringIn30Days: number };
  /** null without the right to read the log; `activity` is then empty. */
  denied14Days: number | null;
  holders: Array<{ roleId: string; label: string; count: number }>;
  activity: Array<{ date: string; actions: number; denied: number }>;
  matrix: { products: Array<{ code: string; label: string }>; roles: Array<{ roleId: string; label: string; cells: Array<{ enabled: number; total: number }> }> };
  review: ReviewItem[];
};
