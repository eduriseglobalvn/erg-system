import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { AccessConsole } from "@/features/iam/components/access-console";
import type { AccessSearch } from "@/features/iam/lib/access-search";
import { createIamApi, iamFailure, iamOverview, iamRoleDetails, roleDetail } from "@/test/fixtures/iam-fixtures";

const state = vi.hoisted(() => ({ permissions: [] as string[], request: undefined as unknown }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: (...args: unknown[]) => (state.request as (...input: unknown[]) => Promise<unknown>)(...args),
}));
vi.mock("@/platform/auth/api/auth-storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/auth/api/auth-storage")>()),
  getAuthScope: () => ({ session: { deniedPermissions: [], permissions: state.permissions } }),
}));

const READ = ["rbac.role.read"];
const ALL = ["*"];
let api: ReturnType<typeof createIamApi>;
const went = vi.fn();
const setDirty = vi.fn();
const openAuditLog = vi.fn();

function Harness({ start }: { start: AccessSearch }) {
  const [search, setSearch] = useState(start);
  return <AccessConsole go={(next) => { went(next); setSearch(next); }} openAuditLog={openAuditLog} search={search} setDirty={setDirty} />;
}

function open(start: AccessSearch, permissions = ALL) {
  state.permissions = permissions;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><Harness start={start} /></QueryClientProvider>);
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const contained = () => [...document.querySelectorAll(".MuiButton-contained")].map((node) => node.textContent);

beforeEach(() => {
  api = createIamApi();
  state.request = api.request;
  // Wide screen: the side panels are columns.
  vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: () => undefined, addListener: () => undefined, matches: true, media: query, removeEventListener: () => undefined, removeListener: () => undefined }));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

describe("frame", () => {
  test("counts on the tabs come from the API; the log tab opens the log page", async () => {
    open({});
    await screen.findByRole("tab", { name: /Thành viên\s*42/ });
    expect(await screen.findByRole("tab", { name: /Danh mục quyền\s*7/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Màn hình\s*2/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Nhật ký" }));
    expect(openAuditLog).toHaveBeenCalledOnce();
  });

  test.each(["overview", "members", "groups", "roles", "permissions", "screens"] as const)("someone who may only read sees no write button on %s", async (tab) => {
    open({ tab, ...(tab === "members" ? { id: "u-an" } : tab === "groups" ? { id: "gr-1" } : {}) }, READ);
    await waitFor(() => expect(document.querySelector(".MuiSkeleton-root")).toBeNull());
    expect(contained()).toEqual([]);
    expect(screen.queryByRole("button", { name: /^(Cấp|Thu hồi|Đổi|Tạo|Sửa|Xoá|Gỡ|Thêm|Nhân bản)/ })).toBeNull();
    expect(screen.queryByRole("tab", { name: "Nhật ký" })).toBeNull();
  });

  test("a failed read shows its reason place and a retry", async () => {
    api.on("GET", "roles", () => { throw iamFailure("BOOM", 500); });
    open({ tab: "roles" });
    expect(await screen.findByText("Không tải được vai trò")).toBeInTheDocument();
    expect(button("Thử lại")).toBeInTheDocument();
  });
});

describe("roles", () => {
  test("switches are grouped, name what they do, and mark what differs from the default", async () => {
    open({ id: "role_x_books", tab: "roles" });
    const view = await screen.findByRole("switch", { name: "Điểm · Xem" });
    expect(view).toBeChecked();
    expect(view).toBeDisabled();
    expect(screen.getByRole("switch", { name: "Điểm · Nhập (khác mặc định)" })).not.toBeChecked();
    // A product where nothing is on starts folded.
    expect(screen.queryByRole("switch", { name: "Nhật ký hệ thống · Xem" })).toBeNull();
    fireEvent.click(button(/Nền tảng/));
    expect(screen.getByRole("switch", { name: "Nhật ký hệ thống · Xem" })).not.toBeChecked();
    expect(screen.getAllByRole("switch")).toHaveLength(7);
    expect(contained()).toEqual(["Tạo vai trò tuỳ chỉnh"]);
  });

  test("a locked role cannot be edited, by button or by address", async () => {
    open({ id: "role_x_root", mode: "edit", tab: "roles" });
    expect(await screen.findByText(/không ai sửa được/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sửa vai trò" })).toBeNull();
    screen.getAllByRole("switch").forEach((node) => expect(node).toBeDisabled());
  });

  test("editing previews on the server, then saves the whole switch list with the version", async () => {
    open({ id: "role_x_books", mode: "edit", tab: "roles" });
    fireEvent.click(await screen.findByRole("switch", { name: "Điểm · Chốt" }));
    // The backend fixed this one.
    expect(screen.getByRole("switch", { name: "Điểm · Xem" })).toBeDisabled();
    expect(await screen.findByText("+ Điểm · Chốt")).toBeInTheDocument();
    expect(screen.getByText(/5 người đang giữ vai trò này/)).toBeInTheDocument();
    expect(screen.getByText("Mở thêm màn hình: Sổ điểm chi tiết")).toBeInTheDocument();
    expect(setDirty).toHaveBeenLastCalledWith(true);
    const actions = ["ams.value:view", "lms.grade:finalize", "lms.grade:view"];
    expect(api.last("POST", "roles/role_x_books/preview")?.body).toEqual({ actions });
    fireEvent.click(button("Lưu thay đổi"));
    await waitFor(() => expect(went).toHaveBeenLastCalledWith({ id: "role_x_books", tab: "roles" }));
    expect(api.last("PUT", "roles/role_x_books")?.body).toEqual({ actions, version: 7 });
    expect(setDirty).toHaveBeenLastCalledWith(false);
  });

  test("somebody else saved first: take their version, keep my change, save on top", async () => {
    let conflict = true;
    api.on("PUT", "roles/role_x_books", () => { if (conflict) throw iamFailure("ROLE_VERSION_CONFLICT"); return iamRoleDetails[1]; });
    open({ id: "role_x_books", mode: "edit", tab: "roles" });
    fireEvent.click(await screen.findByRole("switch", { name: "Điểm · Chốt" }));
    fireEvent.click(button("Lưu thay đổi"));
    expect(await screen.findByText(/vừa được người khác sửa/)).toBeInTheDocument();
    expect(button("Lưu thay đổi")).toBeDisabled();
    api.on("GET", "roles/role_x_books", () => roleDetail({ ...iamRoleDetails[1].role, version: 8 }, ["lms.grade:view", "ams.value:view", "ams.asset:view"]));
    conflict = false;
    fireEvent.click(button("Tải bản mới, giữ thay đổi của tôi"));
    await waitFor(() => expect(screen.getByRole("switch", { name: /Tài sản · Xem/ })).toBeChecked());
    fireEvent.click(button("Lưu thay đổi"));
    await waitFor(() => expect(api.last("PUT", "roles/role_x_books")?.body).toEqual({ actions: ["ams.asset:view", "ams.value:view", "lms.grade:finalize", "lms.grade:view"], version: 8 }));
  });

  test("undoing every change leaves nothing to save", async () => {
    open({ id: "role_x_books", mode: "edit", tab: "roles" });
    const chot = await screen.findByRole("switch", { name: "Điểm · Chốt" });
    fireEvent.click(chot);
    expect(button("Lưu thay đổi")).toBeEnabled();
    fireEvent.click(button("Bỏ thay đổi"));
    expect(button("Lưu thay đổi")).toBeDisabled();
    expect(setDirty).toHaveBeenLastCalledWith(false);
  });

  test("restore default asks first, then calls the server", async () => {
    open({ id: "role_x_books", mode: "edit", tab: "roles" });
    fireEvent.click(await screen.findByRole("button", { name: "Khôi phục mặc định" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Ảnh hưởng 5 người/)).toBeInTheDocument();
    expect(api.last("POST", "roles/role_x_books/restore-default")).toBeUndefined();
    fireEvent.click(within(dialog).getByRole("button", { name: "Khôi phục mặc định" }));
    await waitFor(() => expect(api.last("POST", "roles/role_x_books/restore-default")).toBeDefined());
    await waitFor(() => expect(went).toHaveBeenLastCalledWith({ id: "role_x_books", tab: "roles" }));
  });

  test("a new role needs a name, a scope and a switch", async () => {
    open({ mode: "new", tab: "roles" });
    fireEvent.click(await screen.findByRole("button", { name: "Lưu vai trò" }));
    expect(await screen.findByText("Nhập tên vai trò")).toBeInTheDocument();
    expect(screen.getByText("Chọn ít nhất một loại phạm vi")).toBeInTheDocument();
    expect(api.calls.some((call) => call.method === "POST" && call.path === "roles")).toBe(false);
  });

  test("cloning starts from the switches and scopes of the role, and says where it came from", async () => {
    open({ id: "role_x_books", mode: "new", tab: "roles" });
    expect(await screen.findByRole("switch", { name: "Giá mua · Xem" })).toBeChecked();
    fireEvent.change(screen.getByRole("textbox", { name: /Tên vai trò/ }), { target: { value: " Sổ sách chỉ xem " } });
    fireEvent.click(screen.getByRole("switch", { name: "Giá mua · Xem" }));
    fireEvent.click(button("Lưu vai trò"));
    await waitFor(() => expect(went).toHaveBeenLastCalledWith({ id: "role_x_guest", tab: "roles" }));
    expect(api.last("POST", "roles")?.body).toEqual({ actions: ["lms.grade:view"], basedOn: "role_x_books", label: "Sổ sách chỉ xem", scopeTypes: ["TENANT", "CENTER"] });
  });

  test("a custom role tells which switch its screens still wait for", async () => {
    open({ id: "role_x_guest", mode: "edit", tab: "roles" });
    expect(await screen.findByText("Chưa mở được màn hình nào")).toBeInTheDocument();
    expect(screen.getByText("Cần thêm: admin.workspace.access để mở «Bảng điểm lớp».")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Điểm · Xem" }));
    await waitFor(() => expect(screen.queryByText(/^Cần thêm/)).toBeNull());
  });

  test("a custom role saves its name and scopes too, and a role in use cannot be deleted", async () => {
    const { unmount } = open({ id: "role_x_guest", mode: "edit", tab: "roles" });
    fireEvent.change(await screen.findByRole("textbox", { name: /Tên vai trò/ }), { target: { value: "Hiệu trưởng trường liên kết" } });
    expect(screen.getByText("Tạo từ:")).toHaveTextContent("Tạo từ: Chức danh Sổ sách");
    expect(screen.queryByRole("button", { name: "Khôi phục mặc định" })).toBeNull();
    fireEvent.click(button("Lưu vai trò"));
    await waitFor(() => expect(api.last("PUT", "roles/role_x_guest")?.body).toEqual({ actions: ["lms.grade:view"], description: "Mô tả Trường liên kết", label: "Hiệu trưởng trường liên kết", scopeTypes: ["SCHOOL"], version: 3 }));
    unmount();
    api.on("DELETE", "roles/role_x_guest", () => { throw iamFailure("ROLE_IN_USE"); });
    open({ id: "role_x_guest", tab: "roles" });
    fireEvent.click(await screen.findByRole("button", { name: "Xoá" }));
    fireEvent.click(await screen.findByRole("button", { name: "Xoá vai trò" }));
    expect(await screen.findByText(/Còn lượt cấp quyền đang dùng vai trò này/)).toBeInTheDocument();
  });

  test("two roles side by side", async () => {
    open({ id: "role_x_books", tab: "roles" });
    fireEvent.click(await screen.findByRole("button", { name: "So sánh" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});

describe("members", () => {
  test("a person's roles, scopes and group, and nothing raw", async () => {
    open({ tab: "members" });
    const row = (await screen.findByText("Nguyễn Văn An")).closest("tr")!;
    expect(row).toHaveTextContent("Chức danh Sổ sách");
    expect(row).toHaveTextContent("qua nhóm Phòng đào tạo · hết hạn 31/01/2099");
    expect((screen.getByText("Trần Hiệu Trưởng").closest("tr"))).toHaveTextContent("Ngoài tổ chức");
    fireEvent.click(row);
    const panel = await screen.findByRole("complementary");
    const cards = await within(panel).findAllByTestId("grant-card");
    expect(cards).toHaveLength(2);
    // The one from the group is changed on the group.
    expect(within(cards[0]).getByRole("button", { name: "Thu hồi" })).toBeInTheDocument();
    expect(within(cards[1]).queryByRole("button")).toBeNull();
    expect(panel).toHaveTextContent("2 trên 3 việc");
  });

  test("filters go to the server; search starts again at the first page", async () => {
    open({ role: "role_x_books", tab: "members" });
    await screen.findByText("Nguyễn Văn An");
    fireEvent.change(screen.getByLabelText("Tìm thành viên"), { target: { value: "hieu" } });
    await waitFor(() => expect(api.last("GET", "members")?.params).toEqual({ page: "0", query: "hieu", roleId: "role_x_books", size: "25" }));
  });

  test("revoking sends the reason; the last full-access person is refused in words", async () => {
    let refuse = true;
    api.on("DELETE", "grants/g-1", () => { if (refuse) throw iamFailure("LAST_ADMIN"); return undefined; });
    open({ id: "u-an", tab: "members" });
    fireEvent.click(await screen.findByRole("button", { name: "Thu hồi" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Lý do"), { target: { value: "nghỉ việc" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Thu hồi" }));
    expect(await within(dialog).findByText(/người cuối cùng có toàn quyền/)).toBeInTheDocument();
    refuse = false;
    fireEvent.click(within(dialog).getByRole("button", { name: "Thu hồi" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.last("DELETE", "grants/g-1")?.params).toEqual({ reason: "nghỉ việc" });
  });

  test("changing the end date", async () => {
    open({ id: "u-an", tab: "members" });
    fireEvent.click(await screen.findByRole("button", { name: "Đổi thời hạn" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("radio", { name: "30 ngày" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu thời hạn" }));
    await waitFor(() => expect(api.last("PATCH", "grants/g-1")?.body).toEqual({ expiresAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/) }));
  });

  test("the check says which grant allows it", async () => {
    open({ id: "u-an", tab: "members" });
    const field = await screen.findByRole("combobox", { name: "Việc" });
    fireEvent.change(field, { target: { value: "Điểm · Xem" } });
    fireEvent.click(await screen.findByRole("option", { name: "Điểm · Xem" }));
    expect(await screen.findByText("Được phép")).toBeInTheDocument();
    expect(screen.getByText("Nhờ lượt cấp «Chức danh Sổ sách» tại Trung tâm Quận 1.")).toBeInTheDocument();
    expect(api.last("GET", "explain")?.params).toEqual({ action: "lms.grade:view", userId: "u-an" });
  });
});

describe("grant dialog", () => {
  const next = () => fireEvent.click(button("Tiếp tục"));

  /** From a clean dialog to the last step. */
  async function reachLastStep(person: string, role: string, scope: string) {
    fireEvent.click(await screen.findByRole("button", { name: "Cấp quyền" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByRole("radio", { name: new RegExp(person) }));
    next();
    fireEvent.click(await within(dialog).findByRole("radio", { name: new RegExp(role) }));
    next();
    if (scope) {
      fireEvent.change(within(dialog).getByLabelText("Tìm phạm vi"), { target: { value: scope } });
      fireEvent.click(await within(dialog).findByRole("radio", { name: new RegExp(scope) }));
    }
    next();
    return dialog;
  }

  test("every step must be filled before the next one", async () => {
    open({ tab: "members" });
    fireEvent.click(await screen.findByRole("button", { name: "Cấp quyền" }));
    await screen.findByRole("dialog");
    next();
    expect(await screen.findByText("Chọn một người hoặc một nhóm.")).toBeInTheDocument();
  });

  test("a staff grant goes out with scope and reason, then the dialog closes", async () => {
    open({ tab: "members" });
    const dialog = await reachLastStep("Nguyễn Văn An", "Chức danh Sổ sách", "Trung tâm Quận 1");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cấp quyền" }));
    expect(await within(dialog).findByText("Chọn thời hạn.")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("radio", { name: "Không thời hạn" }));
    fireEvent.change(within(dialog).getByLabelText("Lý do"), { target: { value: "thay ca" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cấp quyền" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.last("POST", "grants")?.body).toEqual({ principalId: "u-an", principalType: "USER", reason: "thay ca", roleId: "role_x_books", scopeId: "c-1", scopeType: "CENTER" });
  });

  test("an outside account has no «Không thời hạn» and may only be placed where the role allows", async () => {
    open({ tab: "members" });
    const dialog = await reachLastStep("Trần Hiệu Trưởng", "Trường liên kết", "Hoa Mai");
    expect(api.calls.filter((call) => call.path === "scopes" && call.params.query).every((call) => call.params.type === "SCHOOL")).toBe(true);
    expect(within(dialog).queryByRole("radio", { name: "Không thời hạn" })).toBeNull();
    fireEvent.click(within(dialog).getByRole("radio", { name: "90 ngày" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Cấp quyền" }));
    await waitFor(() => expect(api.last("POST", "grants")?.body).toMatchObject({ expiresAt: expect.any(String), principalId: "u-ext", scopeId: "s-1", scopeType: "SCHOOL" }));
  });

  test.each([
    ["SCOPE_NOT_ALLOWED_FOR_ROLE", /không cấp được ở loại phạm vi/], ["SCOPE_NOT_FOUND", /Không tìm thấy phạm vi/], ["EXPIRY_REQUIRED_FOR_EXTERNAL", /phải có ngày hết hạn/],
    ["GRANT_EXCEEDS_OWN_ACCESS", /chính bạn chưa được làm/], ["EXCLUSIVE_ROLE_CONFLICT", /không giữ kèm vai trò khác/], ["DUPLICATE_GRANT", /đã có đúng vai trò và phạm vi đó/],
  ])("%s is explained and the dialog stays open", async (code, text) => {
    api.on("POST", "grants", () => { throw iamFailure(code, 422); });
    open({ tab: "members" });
    const dialog = await reachLastStep("Nguyễn Văn An", "Chức danh Gốc", "");
    fireEvent.click(within(dialog).getByRole("radio", { name: "Không thời hạn" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Cấp quyền" }));
    expect(await within(dialog).findByText(text)).toBeInTheDocument();
  });

  test.each([[ALL, true], [["rbac.role.read", "rbac.role.assign"], false]])("a role that writes, for an outsider: only full access may confirm (%s)", async (permissions, canConfirm) => {
    api.on("POST", "grants", (call) => { if (!(call.body as { confirmExternalWrite?: boolean }).confirmExternalWrite) throw iamFailure("WRITE_ROLE_FOR_EXTERNAL", 422); return {}; });
    open({ tab: "members" }, permissions);
    const dialog = await reachLastStep("Trần Hiệu Trưởng", "Trường liên kết", "Hoa Mai");
    fireEvent.click(within(dialog).getByRole("radio", { name: "30 ngày" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Cấp quyền" }));
    expect(await within(dialog).findByText(/người nhận là tài khoản ngoài tổ chức\./)).toBeInTheDocument();
    if (!canConfirm) {
      expect(within(dialog).queryByRole("checkbox")).toBeNull();
      expect(within(dialog).getByText(/Chỉ người có toàn quyền/)).toBeInTheDocument();
      return;
    }
    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Cấp quyền" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.last("POST", "grants")?.body).toMatchObject({ confirmExternalWrite: true });
  });
});

describe("groups", () => {
  test("lists groups and opens one with its roles and people", async () => {
    open({ tab: "groups" });
    fireEvent.click((await screen.findByText("Phòng đào tạo")).closest("tr")!);
    const panel = await screen.findByRole("complementary");
    expect(await within(panel).findByTestId("grant-card")).toHaveTextContent("Chức danh Gốc");
    fireEvent.click(within(panel).getByRole("button", { name: "Gỡ Nguyễn Văn An" }));
    fireEvent.click(await screen.findByRole("button", { name: "Gỡ khỏi nhóm" }));
    await waitFor(() => expect(api.last("DELETE", "groups/gr-1/members/u-an")).toBeDefined());
  });

  test("a new group needs a name", async () => {
    open({ tab: "groups" });
    fireEvent.click(await screen.findByRole("button", { name: "Tạo nhóm" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Tạo nhóm" }));
    expect(await within(dialog).findByText("Nhập tên nhóm")).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Tên nhóm/ }), { target: { value: "Tổ Toán" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Tạo nhóm" }));
    await waitFor(() => expect(went).toHaveBeenLastCalledWith({ id: "gr-1", tab: "groups" }));
    expect(api.last("POST", "groups")?.body).toEqual({ description: "", name: "Tổ Toán" });
  });
});

describe("overview", () => {
  test("numbers, bars and matrix print their values", async () => {
    open({});
    await waitFor(() => expect(screen.getAllByTestId("access-kpi").map((node) => node.textContent)).toEqual([
      "Thành viên421 nhóm", "Vai trò31 khoá, 1 có sẵn, 1 tuỳ chỉnh", "Lượt cấp quyền1.2346 lượt có thời hạn", "Sắp hết hạn1trong 30 ngày tới", "Bị từ chối4trong 14 ngày qua",
    ]));
    expect(screen.getByTitle("25/12/2026: 80 thao tác, 4 lần bị từ chối")).toBeInTheDocument();
    const matrix = screen.getByRole("table", { name: "Số việc đang bật theo sản phẩm" });
    expect(within(matrix).getByText("1/3")).toBeInTheDocument();
    expect(within(matrix).getByText("–")).toBeInTheDocument();
    expect(contained()).toEqual(["Cấp quyền"]);
  });

  test("the activity chart needs the right to read the log", async () => {
    open({}, READ);
    expect(await screen.findByText("Người giữ từng vai trò")).toBeInTheDocument();
    expect(screen.queryByText(/Thao tác được ghi nhật ký/)).toBeNull();
  });

  test("a reader without the log gets no refused count and no activity chart", async () => {
    api.on("GET", "overview", () => ({ ...iamOverview, activity: [], denied14Days: null }));
    open({});
    await waitFor(() => expect(screen.getAllByTestId("access-kpi")).toHaveLength(4));
    expect(screen.queryByText("Bị từ chối")).toBeNull();
    expect(screen.queryByText(/Thao tác được ghi nhật ký/)).toBeNull();
  });

  test("dormant accounts open as a filtered member list that can be cleared", async () => {
    api.on("GET", "overview", () => ({ ...iamOverview, review: [{ code: "DORMANT_WITH_ACCESS", count: 1, detail: "", severity: "RISK", title: "Lâu không đăng nhập" }] }));
    open({});
    const look = await screen.findByRole("button", { name: "Xem: Lâu không đăng nhập" });
    await waitFor(() => expect(look).toBeEnabled());
    fireEvent.click(look);
    const chip = (await screen.findByText("Không đăng nhập 90 ngày")).parentElement!;
    await waitFor(() => expect(api.last("GET", "members")?.params.dormantDays).toBe("90"));
    fireEvent.click(within(chip).getByTestId("CancelIcon"));
    await waitFor(() => expect(api.last("GET", "members")?.params.dormantDays).toBeUndefined());
  });

  test("each finding leads to where it is fixed; an unknown one is still shown", async () => {
    open({});
    const admins = await screen.findByRole("button", { name: "Xem: 2 người có toàn quyền" });
    // Until the roles are known the link would lose its filter.
    await waitFor(() => expect(admins).toBeEnabled());
    fireEvent.click(admins);
    expect(went).toHaveBeenLastCalledWith({ role: "role_x_root", tab: "members" });
    cleanup();
    open({});
    expect(await screen.findByText("Việc lạ")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Xem: Việc lạ" })).toBeNull();
    await waitFor(() => expect(button("Xem: 1 lượt cấp sắp hết hạn")).toBeEnabled());
    fireEvent.click(button("Xem: 1 lượt cấp sắp hết hạn"));
    fireEvent.click(await screen.findByRole("button", { name: "Mở Nguyễn Văn An" }));
    expect(api.last("GET", "grants")?.params).toMatchObject({ expiringWithinDays: "30", status: "ACTIVE" });
    expect(went).toHaveBeenLastCalledWith({ id: "u-an", tab: "members" });
  });
});

describe("screens and catalog", () => {
  test("a screen shows what opens it and who may press each button", async () => {
    open({ tab: "screens" });
    const table = await screen.findByRole("table", { name: "Nút và thao tác trong màn hình" });
    await waitFor(() => expect(table).toHaveTextContent("Chốt điểmĐiểm · ChốtChức danh Gốc"));
    expect(screen.getByText("cần việc «Điểm · Xem»")).toBeInTheDocument();
    cleanup();
    open({ id: "ams.dashboard", tab: "screens" });
    expect(await screen.findByRole("table", { name: "Biểu đồ và ô số" })).toHaveTextContent("Tiền");
  });

  test("the catalog finds a switch by name without accents or by permission name", async () => {
    open({ tab: "permissions" });
    const field = await screen.findByLabelText("Tìm việc hoặc mã quyền");
    fireEvent.change(field, { target: { value: "gia mua" } });
    expect(screen.getByText("ams.finance")).toBeInTheDocument();
    expect(screen.queryByText("lms.grade.read")).toBeNull();
    fireEvent.change(field, { target: { value: "lms.grade.fin" } });
    expect(screen.getByText("lms.grade.finalize")).toBeInTheDocument();
    fireEvent.change(field, { target: { value: "zzz" } });
    expect(screen.getByText("Không có việc nào khớp")).toBeInTheDocument();
  });
});
