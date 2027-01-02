import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps, ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ClassroomStudent } from "@/domain/school/classroom-types";
import { AttendanceSheetOverlays } from "@/features/lms/components/attendance/attendance-sheet-overlays";
import { ScoreSheetOverlays } from "@/features/lms/components/score/score-sheet-overlays";
import { StudentLoginUnlock } from "@/features/lms/student-credentials/student-login-unlock";

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: mocks.apiRequest,
}));

import { ErgDrawer } from "@/components/erg-mui/erg-overlays";
import { StudentProfileDetailDrawer } from "./student-profile-detail-drawer";

const LOGIN_36 = "thcscl.nguyentruonghoangphuongthao38";
const LOGIN_60 = "thcscl.nguyentruonghoangphuongthaoquynhanbaongocminhanh22038";

const student: ClassroomStudent = {
  id: "stu-1",
  name: "Học Sinh Mẫu",
  schoolId: "s1",
  schoolName: "THCS Mẫu",
  classId: "c1",
  className: "6A1",
  gradeLabel: "Khối 6",
  avatarSeed: "HM",
  studentCode: "CL-700-1",
  username: LOGIN_36,
  currentAssignment: "Ôn tập chủ đề 1",
  currentStage: "Đang làm",
  progressRate: 62,
  hasProgressData: false,
  averageScore: 78,
  streakDays: 0,
  completedAssignments: 14,
  status: "steady",
  mentorNote: "Theo dõi tiến độ học tập theo lớp hiện tại.",
  lastActivity: "02/01 13:33",
};
const sparse: ClassroomStudent = { ...student, currentAssignment: "Chưa làm bài nào", currentStage: "Chưa có lượt làm", averageScore: 0, completedAssignments: 0, lastActivity: "Chưa có dữ liệu", mentorNote: "" };
const target = { classId: "c1", studentId: "stu-1", portal: "lms" } as const;

const device = (status: string) => ({ deviceId: "d1", deviceName: "iPhone", status });
const answers = (devices: object[] = [], lock: object = { locked: false }) =>
  mocks.apiRequest.mockImplementation(async (url: string) =>
    url.endsWith("/devices") ? { studentId: "stu-1", limit: 4, devices } : { studentId: "stu-1", ...lock },
  );

function show(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
const drawer = (props: Partial<ComponentProps<typeof StudentProfileDetailDrawer>> = {}) =>
  show(<StudentProfileDetailDrawer onClose={() => {}} student={student} {...props} />);
const loginName = () => screen.getByTestId("login-name");

beforeEach(() => {
  mocks.apiRequest.mockReset();
  answers();
});

describe("the account block", () => {
  it.each([LOGIN_36, LOGIN_60])("shows all of %s and lets it wrap", (username) => {
    drawer({ student: { ...student, username } });
    expect(loginName().textContent).toBe(username);
    const style = getComputedStyle(loginName());
    expect(style.overflowWrap).toBe("anywhere");
    // The original bug: one line, painted over. None of these may come back.
    expect(style.whiteSpace).not.toBe("nowrap");
    expect(style.overflow).not.toBe("hidden");
    expect(style.textOverflow).not.toBe("ellipsis");
  });

  it("keeps only the last digits together, so a name of digits still wraps", () => {
    const username = "1234567890".repeat(4);
    drawer({ student: { ...student, username } });
    expect(loginName().textContent).toBe(username);
    expect(loginName().querySelector("span")?.textContent).toBe(username.slice(-6));
  });

  it("copies the whole login name and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    drawer({ student: { ...student, username: LOGIN_60 } });
    fireEvent.click(screen.getByRole("button", { name: "Sao chép" }));
    expect(await screen.findByRole("button", { name: "Đã sao chép" })).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(LOGIN_60);
    vi.unstubAllGlobals();
  });

  it("says when the clipboard is refused", async () => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    drawer();
    fireEvent.click(screen.getByRole("button", { name: "Sao chép" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Chưa sao chép được");
    vi.unstubAllGlobals();
  });

  it("says there is no account and offers nothing to copy or reset", () => {
    drawer({ student: { ...student, username: undefined }, onResetPassword: () => {}, accountActions: <button type="button">Mở khóa đăng nhập</button>, deviceTarget: target });
    expect(screen.getByText("Chưa có tài khoản")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Sao chép|Cấp lại mật khẩu|Mở khóa/ })).toBeNull();
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(mocks.apiRequest).not.toHaveBeenCalled();
  });

  it("shows why a locked account cannot sign in, with the unlock button", async () => {
    answers([], { locked: true, lockedUntil: "2027-01-02T07:20:00Z" });
    drawer({ accountActions: <StudentLoginUnlock {...target} /> });
    expect(await screen.findByText(/do nhập sai mật khẩu nhiều lần/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mở khóa đăng nhập" })).toBeTruthy();
  });
});

describe("the study content", () => {
  it("shows name, class and code once, and nothing it has no data for", () => {
    drawer();
    const text = screen.getByRole("dialog").textContent ?? "";
    for (const once of ["Học Sinh Mẫu", "6A1", "CL-700-1"]) expect(text.split(once)).toHaveLength(2);
    expect(text).not.toMatch(/Chưa có dữ liệu|Tiến độ|Streak|Gợi ý cho giáo viên|Thiết bị thường dùng|Năng lực|Cần hỗ trợ|Lịch sử chăm sóc/);
    expect(text).toMatch(/Điểm TB.*78.*Hoàn thành.*14 bài.*Ôn tập chủ đề 1.*Đang làm.*Hồ sơ cập nhật 02\/01 13:33/);
  });

  it("shows progress and streak when there are real figures", () => {
    drawer({ student: { ...student, hasProgressData: true, streakDays: 6 } });
    expect(screen.getByRole("dialog").textContent).toMatch(/Tiến độ.*62%.*Streak.*6 ngày/);
  });

  it("shows the hint only when it is about this student", () => {
    drawer({ student: { ...student, mentorNote: "Cần kiểm tra trạng thái tài khoản học sinh." } });
    expect(screen.getByRole("dialog").textContent).toMatch(/Gợi ý cho giáo viên.*Cần kiểm tra trạng thái tài khoản/);
  });

  it("is one short line for a student who has done nothing", () => {
    drawer({ student: sparse });
    const text = screen.getByRole("dialog").textContent ?? "";
    expect(text).toContain("Em chưa làm bài nào.");
    expect(text).not.toMatch(/Điểm TB|Hoàn thành|Bài đang học|Chặng|Hồ sơ cập nhật|Gợi ý|Chưa có dữ liệu/);
  });
});

/** jsdom ignores media queries, so read the rules emotion wrote for an element. */
const rulesFor = (element: Element) => {
  const css = [...document.querySelectorAll("style")].map((style) => style.textContent).join("");
  return [...element.classList].filter((name) => name.startsWith("css-")).map((name) => css.match(new RegExp(`(@media[^{]*\\{)?\\.${name}\\{[^}]*\\}`, "g"))?.join("") ?? "").join("");
};

describe("edges and alignment", () => {
  const head = () => screen.getByRole("heading", { level: 6 }).closest("div")!.parentElement!;
  const paper = () => document.querySelector(".MuiDrawer-paper")!;

  it("fills a phone with square corners, and is 560px with rounded corners from 600px", () => {
    drawer();
    const rules = rulesFor(paper());
    expect(rules).not.toContain("100vw - 20px");
    expect(rules).toMatch(/@media \(min-width:600px\)\{[^}]*width:560px/);
    expect(rules).toMatch(/@media \(min-width:600px\)\{[^}]*border-radius:20px 0 0 20px/);
    expect(rules).toMatch(/@media \(min-width:0px\)\{[^}]*border-radius:0/);
  });

  it("starts the head, the tab text and the footer on the content's 16px line", () => {
    drawer({ deviceTarget: target });
    expect(getComputedStyle(head()).paddingLeft).toBe("16px");
    const tab = getComputedStyle(screen.getByRole("tab", { name: "Học tập" }));
    expect([tab.paddingLeft, tab.alignItems]).toEqual(["16px", "flex-start"]);
    expect(getComputedStyle(screen.getByRole("tablist").parentElement!.parentElement!).paddingLeft || "0").toMatch(/^0(px)?$/);
    expect(getComputedStyle(screen.getByRole("button", { name: "Đóng" }).parentElement!).paddingLeft).toBe("16px");
    expect(rulesFor(head())).toContain("safe-area-inset-top");
  });

  it("pads the tab content 16px, and gives up its own scroll on a screen up to 700px high", () => {
    drawer({ deviceTarget: target });
    const panel = screen.getByRole("tabpanel");
    expect(getComputedStyle(panel).paddingLeft).toBe("16px");
    expect(rulesFor(panel)).toMatch(/@media \(max-height: ?700px\)\{[^}]*overflow:visible/);
  });

  it("leaves other drawers' head as it was", () => {
    render(<ErgDrawer onClose={() => {}} open title="Ngăn khác">x</ErgDrawer>);
    expect(getComputedStyle(head()).paddingLeft).toBe("24px");
  });

  it.each(["Đóng", "Đóng ngăn"])("closes by «%s»", (name) => {
    const onClose = vi.fn();
    drawer({ onClose });
    fireEvent.click(screen.getByRole("button", { name }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("what each caller passes", () => {
  it("class students: «Báo nghỉ học» at the end of the study content, no tabs, no reset", () => {
    drawer({ enrollmentActions: <button type="button">Báo nghỉ học</button> });
    expect(screen.getByRole("button", { name: "Báo nghỉ học" })).toBeTruthy();
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cấp lại mật khẩu" })).toBeNull();
  });

  it("class management: two tabs, study first, and the dot without opening the device tab", async () => {
    answers([device("PENDING")]);
    drawer({ deviceTarget: target, onResetPassword: () => {} });
    const devicesTab = await screen.findByRole("tab", { name: "Thiết bị (0/4), có máy chờ duyệt" });
    expect(screen.getByRole("tab", { name: "Học tập" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("button", { name: "Cấp lại mật khẩu" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Duyệt" })).toBeNull();

    fireEvent.click(devicesTab);
    expect(within(screen.getByRole("tabpanel")).getByRole("button", { name: "Duyệt" })).toBeTruthy();
    // The label and the list share one query: opening the tab asks nothing new.
    expect(mocks.apiRequest).toHaveBeenCalledTimes(1);
  });

  it("class management: counts signed-in devices, and approving the waiting one clears the dot", async () => {
    mocks.apiRequest.mockImplementation(async (url: string) => ({
      studentId: "stu-1",
      limit: 4,
      devices: [device("ACTIVE"), { ...device(url.endsWith("/approve") ? "APPROVED" : "PENDING"), deviceId: "d2" }],
    }));
    drawer({ deviceTarget: target });
    fireEvent.click(await screen.findByRole("tab", { name: "Thiết bị (1/4), có máy chờ duyệt" }));
    fireEvent.click(screen.getByRole("button", { name: "Duyệt" }));
    expect(await screen.findByRole("tab", { name: "Thiết bị (1/4)" })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: /chờ duyệt/ })).toBeNull();
  });

  it("class management: the device tab says it is loading, then that it failed, and retries", async () => {
    let fail = (_reason: Error) => {};
    mocks.apiRequest.mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject; }));
    drawer({ deviceTarget: target });
    fireEvent.click(screen.getByRole("tab", { name: "Thiết bị" }));
    expect(screen.getByText("Đang tải danh sách thiết bị…")).toBeTruthy();
    fail(new Error("offline"));
    expect(await screen.findByText("Chưa tải được danh sách thiết bị.")).toBeTruthy();
    answers([device("ACTIVE")]);
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    await waitFor(() => expect(screen.getByText("iPhone")).toBeTruthy());
  });

  it("attendance sheet: account and study only", () => {
    show(<AttendanceSheetOverlays controller={{ selectedStudent: student, contextMenu: null } as never} />);
    expect(loginName().textContent).toBe(LOGIN_36);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("button", { name: /Cấp lại|Báo nghỉ|Mở khóa/ })).toBeNull();
  });

  it("score sheet: the status select, without tabs", () => {
    show(<ScoreSheetOverlays controller={{ selectedStudent: student, contextMenu: null, pendingClassification: null, getStudentState: () => "active" } as never} />);
    expect(screen.getByText("Trạng thái")).toBeTruthy();
    expect(screen.getByRole("combobox")).toBeTruthy();
    expect(screen.queryByRole("tablist")).toBeNull();
  });
});
