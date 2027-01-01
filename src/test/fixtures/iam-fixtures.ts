import type {
  AccessCatalog, AccessOverview, AccessScreen, ActionRef, Grant, GroupDetail, Member, MemberDetail, RoleDetail, RoleSummary, ScopeOption,
} from "@/features/iam/types/iam-types";
import { ApiClientError } from "@/lib/api-client/errors";

/** Answers of the access console API in the shape of the contract. Role names are made up on purpose: the console must know none. */

export const iamCatalog: AccessCatalog = {
  products: [
    { code: "LMS", label: "Đào tạo (LMS)", resources: [
      { code: "lms.grade", label: "Điểm", actions: [
        { code: "view", dataClass: "NORMAL", label: "Xem", permissions: ["lms.grade.read"] },
        { code: "write", dataClass: "NORMAL", label: "Nhập", permissions: ["lms.grade.write"] },
        { code: "finalize", dataClass: "NORMAL", label: "Chốt", permissions: ["lms.grade.finalize"] },
      ] },
    ] },
    { code: "AMS", label: "Tài sản IT (AMS)", resources: [
      { code: "ams.asset", label: "Tài sản", actions: [{ code: "view", dataClass: "NORMAL", label: "Xem", permissions: ["ams.read"] }] },
      { code: "ams.value", label: "Giá mua", actions: [{ code: "view", dataClass: "MONEY", label: "Xem", permissions: ["ams.finance"] }] },
    ] },
    { code: "PLATFORM", label: "Nền tảng", resources: [
      { code: "rbac.role", label: "Vai trò và quyền", actions: [{ code: "view", dataClass: "NORMAL", label: "Xem", permissions: ["rbac.role.read"] }] },
      { code: "audit.log", label: "Nhật ký hệ thống", actions: [{ code: "view", dataClass: "PERSONAL", label: "Xem", permissions: ["audit.read"] }] },
    ] },
  ],
  scopeTypes: [
    { code: "TENANT", label: "Toàn tổ chức" }, { code: "CENTER", label: "Trung tâm" }, { code: "SCHOOL", label: "Trường" }, { code: "CLASS", label: "Lớp" },
  ],
};

const ACTION_TOTAL = 7;

function roleSummary(patch: Partial<RoleSummary> & Pick<RoleSummary, "id" | "label">): RoleSummary {
  return {
    adjusted: 0, code: patch.id.toUpperCase(), description: `Mô tả ${patch.label}`, enabledActions: 0, exclusive: false, externalAllowed: false, holders: 1,
    kind: "BUILT_IN", position: patch.label, scopeTypes: ["TENANT"], status: "ACTIVE", totalActions: ACTION_TOTAL, updatedAt: null, version: 1, ...patch,
  };
}

/** A role as switches: `on` are the enabled refs, `defaults` what it was made with. */
export function roleDetail(role: RoleSummary, on: ActionRef[], defaults: ActionRef[] = on, locked: ActionRef[] = []): RoleDetail {
  const products = iamCatalog.products.map((product) => {
    const resources = product.resources.map((resource) => ({
      actions: resource.actions.map((action) => {
        const ref = `${resource.code}:${action.code}`;
        return { code: action.code, defaultEnabled: defaults.includes(ref), enabled: on.includes(ref), label: action.label, locked: locked.includes(ref) };
      }),
      code: resource.code,
      label: resource.label,
    }));
    const actions = resources.flatMap((resource) => resource.actions);
    return { code: product.code, enabledActions: actions.filter((action) => action.enabled).length, label: product.label, resources, totalActions: actions.length };
  });
  return { canDo: ["Xem điểm"], cannotDo: ["Sửa vai trò"], otherPermissions: ["admin.workspace.access"], products, role: { ...role, enabledActions: on.length } };
}

const EVERY = iamCatalog.products.flatMap((product) => product.resources.flatMap((resource) => resource.actions.map((action) => `${resource.code}:${action.code}`)));

export const iamRoleDetails: RoleDetail[] = [
  roleDetail(roleSummary({ holders: 2, id: "role_x_root", kind: "LOCKED", label: "Chức danh Gốc" }), EVERY),
  roleDetail(
    roleSummary({ adjusted: 1, holders: 5, id: "role_x_books", label: "Chức danh Sổ sách", scopeTypes: ["TENANT", "CENTER"], version: 7 }),
    ["lms.grade:view", "ams.value:view"], ["lms.grade:view", "lms.grade:write", "ams.value:view"], ["lms.grade:view"],
  ),
  roleDetail(roleSummary({ basedOn: "role_x_books", externalAllowed: true, holders: 0, id: "role_x_guest", kind: "CUSTOM", label: "Trường liên kết", scopeTypes: ["SCHOOL"], version: 3 }), ["lms.grade:view"]),
];

export function iamGrant(patch: Partial<Grant> = {}): Grant {
  return {
    expiresAt: null, grantedAt: "2026-08-12T03:00:00Z", grantedBy: "u-root", grantedByName: "Lê Quản Trị", id: "g-1", principalId: "u-an", principalName: "Nguyễn Văn An", principalType: "USER",
    reason: null, roleId: "role_x_books", roleKind: "BUILT_IN", roleLabel: "Chức danh Sổ sách", scopeId: "c-1", scopeLabel: "Trung tâm Quận 1", scopeType: "CENTER", source: "DIRECT", status: "ACTIVE",
    viaGroupId: null, viaGroupName: null, ...patch,
  };
}

export const iamMembers: Member[] = [
  {
    accountType: "STAFF", email: "an@erg.test", external: false, fullName: "Nguyễn Văn An",
    grants: [iamGrant(), iamGrant({ expiresAt: "2099-01-31T16:59:59Z", id: "g-2", roleId: "role_x_root", roleKind: "LOCKED", roleLabel: "Chức danh Gốc", scopeId: null, scopeLabel: "Toàn tổ chức", scopeType: "TENANT", source: "GROUP", viaGroupId: "gr-1", viaGroupName: "Phòng đào tạo" })],
    lastLoginAt: "2026-03-07T03:05:00Z", status: "ACTIVE", userId: "u-an",
  },
  { accountType: "STAFF", email: "hieutruong@truong.test", external: true, fullName: "Trần Hiệu Trưởng", grants: [], lastLoginAt: null, status: "ACTIVE", userId: "u-ext" },
];

export const iamMemberDetails: MemberDetail[] = iamMembers.map((member) => ({
  ...member,
  products: member.grants.length ? [{ code: "LMS", enabledActions: 2, label: "Đào tạo (LMS)", totalActions: 3 }, { code: "AMS", enabledActions: 0, label: "Tài sản IT (AMS)", totalActions: 2 }] : [],
  screens: member.grants.length ? [{ code: "admin.grades", label: "Bảng điểm lớp", portalLabel: "Cổng quản trị" }] : [],
}));

export const iamGroups: GroupDetail[] = [{
  description: "Văn phòng", id: "gr-1", name: "Phòng đào tạo",
  grants: [iamGrant({ id: "g-9", principalId: "gr-1", principalName: "Phòng đào tạo", principalType: "GROUP", roleId: "role_x_root", roleKind: "LOCKED", roleLabel: "Chức danh Gốc", scopeId: null, scopeLabel: "Toàn tổ chức", scopeType: "TENANT" })],
  members: [{ email: "an@erg.test", fullName: "Nguyễn Văn An", userId: "u-an" }],
}];

export const iamScopes: ScopeOption[] = [
  { id: "c-1", label: "Trung tâm Quận 1", parentLabel: null, type: "CENTER" },
  { id: "s-1", label: "Trường Hoa Mai", parentLabel: "Trung tâm Quận 1", type: "SCHOOL" },
  { id: "k-1", label: "Lớp 3A", parentLabel: "Trường Hoa Mai", type: "CLASS" },
];
const SCOPE_PARENT: Record<string, string> = { "k-1": "s-1", "s-1": "c-1" };

export const iamScreens: AccessScreen[] = [
  {
    buttons: [{ code: "admin.grades.finalize", label: "Chốt điểm", also: [], permission: "lms.grade.finalize", roles: ["Chức danh Gốc"] }],
    code: "admin.grades", group: "Trường & lớp", label: "Bảng điểm lớp", open: ["lms.grade.read"], path: "/admin/grades", portal: "ADMIN", requires: [["lms.grade.read"]], portalLabel: "Cổng quản trị",
    roles: ["Chức danh Gốc", "Chức danh Sổ sách", "Trường liên kết"], widgets: [],
  },
  {
    buttons: [], code: "ams.dashboard", group: "Tài sản", label: "=Tổng quan \"tài sản\", lô mua", open: ["ams.read", "ams.unknown"], path: "/ams", portal: "AMS", requires: [["ams.read", "ams.unknown"]], portalLabel: "Cổng tài sản IT", roles: ["Chức danh Gốc"],
    widgets: [{ code: "ams.dashboard.value", dataClass: "MONEY", label: "Giá trị đầu tư theo tháng", permission: "ams.finance", roles: ["Chức danh Gốc", "Chức danh Sổ sách"] }],
  },
];

export const iamOverview: AccessOverview = {
  activity: [{ actions: 120, date: "2026-12-24", denied: 0 }, { actions: 80, date: "2026-12-25", denied: 4 }],
  denied14Days: 4, grants: { expiringIn30Days: 1, total: 1234, withExpiry: 6 }, groups: 1,
  holders: [{ count: 2, label: "Chức danh Gốc", roleId: "role_x_root" }, { count: 5, label: "Chức danh Sổ sách", roleId: "role_x_books" }],
  matrix: {
    products: iamCatalog.products.map(({ code, label }) => ({ code, label })),
    roles: [
      { cells: [{ enabled: 3, total: 3 }, { enabled: 2, total: 2 }, { enabled: 2, total: 2 }], label: "Chức danh Gốc", roleId: "role_x_root" },
      { cells: [{ enabled: 1, total: 3 }, { enabled: 1, total: 2 }, { enabled: 0, total: 2 }], label: "Chức danh Sổ sách", roleId: "role_x_books" },
    ],
  },
  members: 42,
  review: [
    { code: "GRANTS_EXPIRING", count: 1, detail: "Trong 30 ngày tới.", severity: "WARN", title: "1 lượt cấp sắp hết hạn" },
    { code: "ADMIN_HOLDERS", count: 2, detail: "Nên giữ ít người.", severity: "RISK", title: "2 người có toàn quyền" },
    { code: "ROLES_ADJUSTED", count: 1, detail: "Khác với mặc định.", severity: "INFO", title: "1 vai trò đã chỉnh" },
    { code: "SOMETHING_NEW", count: 1, detail: "Mã mới của máy chủ.", severity: "INFO", title: "Việc lạ" },
  ],
  roles: { builtIn: 1, custom: 1, locked: 1, total: 3 },
};

export type IamCall = { body?: unknown; method: string; params: Record<string, string>; path: string };
type Answer = (call: IamCall) => unknown;

/** An error the way the API client throws it: the envelope's `errors` string is the code. */
export const iamFailure = (code: string, status = 409) => new ApiClientError(`server text of ${code}`, code, status);

/** In-memory access console API: `request` stands in for `apiRequest`; `on` replaces one answer; `calls` is what the console sent. */
export function createIamApi() {
  const calls: IamCall[] = [];
  const overrides = new Map<string, Answer>();
  const labelOf = (ref: ActionRef) => iamCatalog.products.flatMap((p) => p.resources.flatMap((r) => r.actions.map((a) => ({ label: `${r.label} · ${a.label}`, ref: `${r.code}:${a.code}` })))).find((item) => item.ref === ref) ?? { label: ref, ref };
  const paged = <T>(items: T[], { params }: IamCall) => ({ items, page: Number(params.page ?? 0), size: Number(params.size ?? 25), total: items.length });
  const roleOf = (id: string) => iamRoleDetails.find((item) => item.role.id === id) ?? iamRoleDetails[1];

  const answer = (call: IamCall): unknown => {
    const custom = overrides.get(`${call.method} ${call.path}`);
    if (custom) return custom(call);
    const [root, id, sub] = call.path.split("/");
    if (call.method === "GET") {
      if (root === "catalog") return iamCatalog;
      if (root === "overview") return iamOverview;
      if (root === "screens") return iamScreens;
      if (root === "roles") return id ? roleOf(id) : iamRoleDetails.map((item) => item.role);
      if (root === "members" && id) return iamMemberDetails.find((item) => item.userId === id);
      if (root === "members") return paged(iamMembers.filter((item) => !call.params.query || `${item.fullName} ${item.email}`.toLowerCase().includes(call.params.query.toLowerCase())), call);
      if (root === "grants") return paged([iamGrant({ expiresAt: "2099-01-31T16:59:59Z" })], call);
      if (root === "groups") return id ? iamGroups.find((item) => item.id === id) : iamGroups.map(({ members, ...group }) => ({ ...group, memberCount: members.length }));
      if (root === "scopes") return iamScopes.filter((item) => item.type === call.params.type && (!call.params.parentId || SCOPE_PARENT[item.id] === call.params.parentId) && (!call.params.query || item.label.toLowerCase().includes(call.params.query.toLowerCase())));
      if (root === "explain") return { allowed: true, missing: [], reasons: [{ grantId: "g-1", roleLabel: "Chức danh Sổ sách", scopeLabel: "Trung tâm Quận 1", source: "DIRECT", viaGroupName: null }] };
    }
    if (root === "roles" && sub === "preview") {
      const before = roleOf(id).products.flatMap((p) => p.resources.flatMap((r) => r.actions.filter((a) => a.enabled).map((a) => `${r.code}:${a.code}`)));
      const after = (call.body as { actions: ActionRef[] }).actions;
      return { added: after.filter((ref) => !before.includes(ref)).map(labelOf), affectedUsers: roleOf(id).role.holders, removed: before.filter((ref) => !after.includes(ref)).map(labelOf), screensGained: ["Sổ điểm chi tiết"], screensLost: [] };
    }
    if (root === "roles" && call.method === "POST" && !id) return { ...iamRoleDetails[2], role: { ...iamRoleDetails[2].role, id: "role_x_guest" } };
    if (root === "roles" && call.method !== "DELETE") return roleOf(id);
    if (root === "grants" && call.method === "POST") return iamGrant();
    if (root === "groups" && call.method === "POST" && !id) return { id: "gr-1" };
    return undefined;
  };

  return {
    calls,
    last: (method: string, path: string) => calls.filter((call) => call.method === method && call.path === path).at(-1),
    on: (method: string, path: string, reply: Answer) => overrides.set(`${method} ${path}`, reply),
    request: async (url: string, init: { body?: unknown; method?: string } = {}) => {
      const { pathname, searchParams } = new URL(url, "http://api.test");
      const marker = "/iam/";
      const call: IamCall = {
        ...(typeof init.body === "string" ? { body: JSON.parse(init.body) as unknown } : {}),
        method: init.method ?? "GET",
        params: Object.fromEntries(searchParams),
        path: pathname.slice(pathname.indexOf(marker) + marker.length),
      };
      calls.push(call);
      return answer(call);
    },
  };
}
