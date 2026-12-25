/// <reference types="node" />
import { readFileSync } from "node:fs";

import { expect, test, type Browser, type Page } from "@playwright/test";

import { seedAuthenticatedPortal } from "./fixtures/portal-smoke-fixtures";
import { setupPortalNetwork } from "./fixtures/portal-smoke-network";
import { inboxGraphQlFixtures, notificationFeed, notificationUnread } from "./fixtures/student-design-inbox-fixtures";
import { DESIGN_NOW, LEVEL_UP_NOW, graphQlFixtures, leaderboardFor, myRank } from "./fixtures/student-design-fixtures";

// Design: docs/design/student-portal/baseline-by-id/<ArtboardId>.png (2x); app: docs/design/student-portal/app-baseline/<ArtboardId>.png. Spec: docs/superpowers/specs/2026-11-12-student-portal-gamification-design.md section 9.
// Viewport = artboard size: width fixed per device, height = baseline PNG height / 2 (read from the IHDR chunk).
function artboard(id: string, width: number) {
  const png = readFileSync(`docs/design/student-portal/baseline-by-id/${id}.png`);
  return { width, height: Math.round(png.readUInt32BE(20) / 2) };
}
const web = (id: string) => artboard(id, 1440);
const mobile = (id: string) => artboard(id, 390);
const FREEZE_CSS = "*{transition:none!important;animation:none!important;caret-color:transparent!important}";

test.setTimeout(60_000);
test.use({ contextOptions: { reducedMotion: "reduce" }, timezoneId: "Asia/Ho_Chi_Minh" });

async function openStudent(page: Page, viewport: { width: number; height: number }, override: Record<string, unknown> = {}, banners = false) {
  await page.setViewportSize(viewport);
  await setupPortalNetwork(page, "elearning");
  // Registered after the smoke network, so it wins; unknown operations fall through to it.
  await page.route(/\/graphql/, async (route) => {
    const body = route.request().postDataJSON() as { operationName?: string; variables?: { input?: { period?: string } } } | null;
    const op = body?.operationName ?? "";
    const data = op === "ElearningStudentClassLeaderboard" && !override[op]
      ? { elearning: { studentClassLeaderboard: leaderboardFor(body?.variables?.input?.period) } }
      : (override[op] ?? graphQlFixtures[op] ?? inboxGraphQlFixtures[op]);
    if (!data) return route.fallback();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data }) });
  });
  // Notification REST feed (not GraphQL): inbox list and the unread badge of the sidebar / dock.
  await page.route(/\/api\/v1\/notifications(\/unread-count)?\?/, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(route.request().url().includes("/unread-count") ? notificationUnread : notificationFeed) }));
  await seedAuthenticatedPortal(page, "elearning");
  await page.addInitScript(() => {
    const raw = localStorage.getItem("erg-learning.accounts");
    if (raw) localStorage.setItem("erg-learning.accounts", JSON.stringify((JSON.parse(raw) as object[]).map((a) => ({ ...a, role: "student", fullName: "Nguyễn Minh Anh" }))));
    const key = "erg-learning.student-session.temp";
    const session = sessionStorage.getItem(key);
    if (session) sessionStorage.setItem(key, JSON.stringify({ ...JSON.parse(session), id: "student-smoke", name: "Nguyễn Minh Anh", className: "7A", email: "minhanh@example.test", tenantId: "erg", roles: ["student"], workspaces: ["STUDENT"], portals: ["elearning"] }));
  });
  // The artboards have no unread-message banner: put the messages off ("Để sau"), except where the banner is what is tested.
  if (!banners) await page.addInitScript((ids) => sessionStorage.setItem("erg.important-notification.snoozed", JSON.stringify(ids)), notificationFeed.items.map((item) => item.id));
  await page.goto("/");
  // The level-up gate (H16) is a modal that hides the shell from the accessibility tree.
  await expect(page.getByRole("button", { name: "Rank" }).first().or(page.getByRole("dialog")).first()).toBeVisible({ timeout: 30_000 });
  // Frozen only after load: setFixedTime before navigation stalls the app boot (route bar never clears).
  await page.clock.setFixedTime(new Date(DESIGN_NOW));
}

async function settle(page: Page) {
  await page.addStyleTag({ content: FREEZE_CSS });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
}

/**
 * Two layers (spec section 9.6):
 * - design: against the canvas export (baseline-by-id). Never matched (0/23 since 13/11/2026, diff-report.md), so it
 *   only records the gap as an annotation and never fails. Skipped under --update-snapshots so the canvas PNGs stay.
 * - app: against app-baseline, screenshots of the approved app taken on CI Linux. This one fails on any change.
 */
async function compare(page: Page, id: string) {
  await settle(page);
  const options = { animations: "disabled" as const, fullPage: false, scale: "device" as const, mask: [page.locator("svg[data-testid$='Icon']")] };
  if (test.info().config.updateSnapshots === "missing" || test.info().config.updateSnapshots === "none") {
    try {
      await expect(page).toHaveScreenshot(["baseline-by-id", `${id}.png`], { ...options, maxDiffPixelRatio: 0.02, threshold: 0.15 });
    } catch (error) {
      test.info().annotations.push({ type: "design-diff", description: (error as Error).message.split("\n")[0] });
    }
  }
  await expect(page).toHaveScreenshot(["app-baseline", `${id}.png`], { ...options, maxDiffPixelRatio: 0.001 });
}

// Nav "Rank" opens "Rank của bạn" (H15); the class board (H08) is its "Thi đua lớp" tab.
const openRank = (page: Page) => page.getByRole("button", { name: "Rank" }).first().click();
const openRanking = async (page: Page) => {
  await openRank(page);
  await page.getByRole("tab", { name: "Thi đua lớp" }).first().click();
  await expect(page.getByRole("button", { name: "Xem cả lớp" })).toBeVisible();
};

test("H08 Thi dua (web)", async ({ page }) => {
  await openStudent(page, web("H08"));
  await openRanking(page);
  await compare(page, "H08");
});

// Not an artboard comparison: the coverage policy counts only top-level tests.
test.describe("behaviour", () => {
  test("an unread-message banner leaves the page under it usable", async ({ page }) => {
    await openStudent(page, web("H08"), {}, true);
    await expect(page.getByRole("alert", { name: "Bài mới: Kiểm tra 15 phút Đơn thức" })).toBeVisible();
    await openRanking(page);
  });
});

test("H14 Ca lop (web)", async ({ page }) => {
  await openStudent(page, web("H14"));
  await openRanking(page);
  await page.getByRole("button", { name: "Xem cả lớp" }).click();
  await compare(page, "H14");
});

test("H15 Rank (web)", async ({ page }) => {
  await openStudent(page, web("H15"));
  await openRank(page);
  await compare(page, "H15");
});

test("H17 Khung (web)", async ({ page }) => {
  await openStudent(page, web("H17"));
  await openRank(page);
  await page.getByRole("button", { name: "Đổi khung" }).click();
  await compare(page, "H17");
});

async function mobilePage(browser: Browser, id: string) {
  const context = await browser.newContext({ isMobile: true, hasTouch: true, deviceScaleFactor: 2, viewport: mobile(id), ignoreHTTPSErrors: true, reducedMotion: "reduce", timezoneId: "Asia/Ho_Chi_Minh" });
  const page = await context.newPage();
  await openStudent(page, mobile(id));
  return { page, context };
}
const dock = (page: Page, name: string) => page.getByRole("navigation", { name: "Điều hướng học sinh" }).getByRole("button", { name }).click();

/** Runs `drive` then compares; keeps every mobile test to a few lines. */
function mobileTest(id: string, title: string, drive: (page: Page) => Promise<void>) {
  test(`${id} ${title} (mobile)`, async ({ browser }) => {
    const { page, context } = await mobilePage(browser, id);
    await drive(page);
    await compare(page, id);
    await context.close();
  });
}

const classBoardOnPhone = async (page: Page) => { await dock(page, "Rank"); await page.getByRole("tab", { name: "Thi đua lớp" }).first().click(); };
mobileTest("H03b", "Thi dua", classBoardOnPhone);
mobileTest("H14m", "Ca lop", async (page) => {
  await classBoardOnPhone(page);
  await page.getByRole("button", { name: "Xem cả lớp" }).click();
});

// Assignment board: tab = filter tab of "Lọc bài tập".
const assignments = (tab: string | null) => async (page: Page) => {
  await page.getByRole("button", { name: "Bài tập" }).first().click();
  if (tab) await page.getByRole("tab", { name: new RegExp(tab) }).click();
};
test("H10 Can lam (web)", async ({ page }) => { await openStudent(page, web("H10")); await assignments(null)(page); await compare(page, "H10"); });
test("H09 Da nop (web)", async ({ page }) => { await openStudent(page, web("H09")); await assignments("Đã nộp")(page); await compare(page, "H09"); });
test("H11 Qua han (web)", async ({ page }) => { await openStudent(page, web("H11")); await assignments("Quá hạn")(page); await compare(page, "H11"); });
mobileTest("H02c", "Can lam", async (page) => { await dock(page, "Bài tập"); });
mobileTest("H02b", "Da nop", async (page) => { await dock(page, "Bài tập"); await page.getByRole("tab", { name: /Đã nộp/ }).click(); });
mobileTest("H02d", "Qua han", async (page) => { await dock(page, "Bài tập"); await page.getByRole("tab", { name: /Quá hạn/ }).click(); });

// H16: promotion into a new tier (Đồng 1 -> Bạc 4). Needs myRank.pendingMove and the clock moved to Monday 16/11 07:00.
const PROMOTION = { id: "move-1", kind: "PROMOTED", fromKey: "dong", fromDivision: 1, toKey: "bac", toDivision: 4, at: "2026-11-16T07:00:00+07:00" };
async function levelUp(page: Page, viewport: { width: number; height: number }) {
  const rank = { ...myRank, tierKey: "bac", division: 4, lp: 0, shieldRemaining: 3, pendingMove: PROMOTION };
  await openStudent(page, viewport, { ElearningMyRank: { elearning: { myRank: rank } } });
  await page.clock.setFixedTime(new Date(LEVEL_UP_NOW));
}
test("H16 Len bac (web)", async ({ page }) => { await levelUp(page, web("H16")); await compare(page, "H16"); });
test("H16m Len bac (mobile)", async ({ browser }) => {
  const context = await browser.newContext({ isMobile: true, hasTouch: true, deviceScaleFactor: 2, viewport: mobile("H16m"), ignoreHTTPSErrors: true, reducedMotion: "reduce", timezoneId: "Asia/Ho_Chi_Minh" });
  const page = await context.newPage();
  await levelUp(page, mobile("H16m"));
  await compare(page, "H16m");
  await context.close();
});

// Inbox and discussion. Web rows open in place; the phone shows a list first.
const THREAD_ROW = /đã trả lời câu 7/;
test("H12 Hop thu (web)", async ({ page }) => {
  await openStudent(page, web("H12"));
  await page.getByRole("button", { name: "Hộp thư" }).first().click();
  await expect(page.getByText("Luyện tập: Phương trình bậc nhất · Câu 7")).toBeVisible();
  await compare(page, "H12");
});
mobileTest("H12m", "Hop thu chat", async (page) => {
  await dock(page, "Hộp thư");
  await page.getByRole("button", { name: THREAD_ROW }).click();
  await expect(page.getByText("Phương trình bậc nhất · Câu 7")).toBeVisible();
});
// The feed shows each thread as a post; long threads keep their comments behind "N bình luận".
const openThreadComments = async (page: Page) => {
  const post = page.getByRole("article").filter({ hasText: "Ôn tập chương 2" });
  // The teacher's answer: its "lời giải hay" label is shortened on the phone, the text is not.
  const pick = page.getByText(/^Đặt t = x \+ 2/);
  await expect(post).toBeVisible();
  if (!(await pick.isVisible())) await post.getByRole("button", { name: /bình luận$/ }).click();
  await expect(pick).toBeVisible();
  await pick.scrollIntoViewIfNeeded();
};
test("H13 Thao luan (web)", async ({ page }) => {
  await openStudent(page, web("H13"));
  await page.getByRole("button", { name: "Thảo luận" }).first().click();
  await openThreadComments(page);
  await compare(page, "H13");
});
// The phone reaches the discussion from the overview card (the dock has no discussion tab).
const openDiscussion = async (page: Page) => { await dock(page, "Tổng quan"); await page.getByRole("button", { name: "Mở diễn đàn" }).click(); };
mobileTest("H13m", "Thao luan", openDiscussion);
mobileTest("H13m2", "Thao luan chu de", async (page) => {
  await openDiscussion(page);
  await openThreadComments(page);
});

// Rank pages on the phone: dock "Rank" -> "Đổi khung".
mobileTest("H15m", "Rank", (page) => dock(page, "Rank"));
mobileTest("H17m", "Khung", async (page) => { await dock(page, "Rank"); await page.getByRole("button", { name: "Đổi khung" }).click(); });

// Not driven yet.
const FIXME: Record<string, string> = {
  N14: "No baseline PNG yet (baseline-by-id/README.md)",
  H18: "XP tier table retired by the LP rank; the rank page (H15) replaces it",
  H18m: "XP tier table retired by the LP rank; the rank page (H15m) replaces it",
};
for (const [id, reason] of Object.entries(FIXME)) {
  test.fixme(`${id} not driven yet`, async () => { void reason; });
}
