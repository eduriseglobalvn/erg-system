import { expect, test, type Page } from "@playwright/test";

import { portalHost, seedAuthenticatedPortal } from "./fixtures/portal-smoke-fixtures";
import { setupPortalNetwork } from "./fixtures/portal-smoke-network";
import { DESIGN_NOW, dashboard } from "./fixtures/student-design-fixtures";

// Assignment kinds (Luyện tập / Kiểm tra) end to end on the mocked network of the smoke harness.
// The backend is NOT running: server rules (one attempt per Kiểm tra, "… 1"/"… 2" numbering) are covered by
// erg-spring integration tests; here we check what the UI does with the server's answers.
test.setTimeout(60_000);
test.use({ contextOptions: { reducedMotion: "reduce" }, timezoneId: "Asia/Ho_Chi_Minh" });

const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }] as const;

const base = { quizId: "quiz-kt", subjectName: "Toán", teacherName: "cô Trần Thị Hạnh", questionCount: 10, totalQuestions: 10, xpReward: 0, closed: false, onTime: null, minutesBeforeDue: null, answeredCount: null, estimatedMinutes: 15 };
// The same Kiểm tra package given twice to 7A: the server named them "… 1" and "… 2" (AssignmentReassignNaming).
const studentAssignments = [
  { ...base, id: "kt-1", title: "Kiểm tra 15 phút: Đơn thức 1", kind: "TEST", status: "submitted", handedIn: true, submittedAt: "2026-11-11T08:15:00+07:00", dueAt: "2026-11-11T09:00:00+07:00", scorePercent: 80, score: 8, maxScore: 10, attemptCount: 1, onTime: true, minutesBeforeDue: 45 },
  { ...base, id: "kt-2", title: "Kiểm tra 15 phút: Đơn thức 2", kind: "TEST", status: "not_started", handedIn: false, submittedAt: null, dueAt: "2026-11-12T20:00:00+07:00", scorePercent: null, score: null, maxScore: null, attemptCount: 0 },
  // Long pill row (kind + due + XP): at 390px it used to push the button out of the card.
  { ...base, id: "lt-2", quizId: "quiz-lt2", title: "Trắc nghiệm: Từ loại tiếng Việt", subjectName: "Ngữ văn", kind: "PRACTICE", status: "not_started", handedIn: false, submittedAt: null, dueAt: "2026-11-13T21:00:00+07:00", scorePercent: null, score: null, maxScore: null, attemptCount: 0, xpReward: 30 },
  { ...base, id: "lt-1", quizId: "quiz-lt", title: "Luyện tập: Phân số", kind: "PRACTICE", status: "submitted", handedIn: true, submittedAt: "2026-11-10T19:00:00+07:00", dueAt: "2026-11-13T20:00:00+07:00", scorePercent: 70, score: 7, maxScore: 10, attemptCount: 3, bestScorePercent: 90, onTime: true, minutesBeforeDue: 60 },
];

async function openStudentBoard(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await setupPortalNetwork(page, "elearning");
  await page.route(/\/graphql/, async (route) => {
    const op = (route.request().postDataJSON() as { operationName?: string } | null)?.operationName;
    if (op !== "ElearningStudentDashboard") return route.fallback();
    const data = { elearning: { studentDashboard: { ...dashboard, assignments: studentAssignments } } };
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data }) });
  });
  await seedAuthenticatedPortal(page, "elearning");
  await page.addInitScript(() => {
    const raw = localStorage.getItem("erg-learning.accounts");
    if (raw) localStorage.setItem("erg-learning.accounts", JSON.stringify((JSON.parse(raw) as object[]).map((a) => ({ ...a, role: "student" }))));
  });
  await page.goto(`${portalHost("elearning")}/`);
  await expect(page.getByRole("button", { name: "Bài tập" }).first()).toBeVisible({ timeout: 30_000 });
  await page.clock.setFixedTime(new Date(DESIGN_NOW));
  await page.getByRole("button", { name: "Bài tập" }).first().click();
}

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);
// Buttons that stick out of their board card (todo-card, submitted card, ...): a clipped card hides them without page scroll.
const buttonsOutsideCard = (page: Page) => page.evaluate(() => [...document.querySelectorAll("main [data-design] button")].filter((b) => {
  const card = b.closest("[data-design]")!.getBoundingClientRect();
  const box = b.getBoundingClientRect();
  return box.width > 0 && box.right > card.right + 0.5;
}).map((b) => b.textContent));

for (const viewport of VIEWPORTS) {
  test(`student board: re-assigned Kiểm tra is numbered, a handed-in Kiểm tra has no second try, Luyện tập can be redone (${viewport.width}px)`, async ({ page }) => {
    await openStudentBoard(page, viewport);
    const main = page.getByRole("main");

    await expect(main.getByText("Kiểm tra 15 phút: Đơn thức 2").first()).toBeVisible();
    await expect(main.getByRole("button", { name: /Bắt đầu làm bài/ }).first()).toBeVisible();
    expect(await buttonsOutsideCard(page)).toEqual([]);

    await page.getByRole("tab", { name: /Đã nộp/ }).click();
    await expect(main.getByText("Kiểm tra 15 phút: Đơn thức 1").first()).toBeVisible();
    await expect(main.getByRole("button", { name: /Xem lại bài làm/ }).first()).toBeVisible();
    // Only the Luyện tập row offers another attempt.
    await expect(main.getByRole("button", { name: /Làm lại/ })).toHaveCount(1);
    await expect(main.getByText("Cao nhất 9 · Gần nhất 7").first()).toBeVisible();
    await expect(main.getByText("Đã làm 3 lần").first()).toBeVisible();

    expect(await noSideScroll(page)).toBeLessThanOrEqual(viewport.width);
  });
}

test("teacher assign form: choosing Kiểm tra shows the time limit (1440px)", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0]);
  await setupPortalNetwork(page, "lms");
  await seedAuthenticatedPortal(page, "lms");
  await page.goto(`${portalHost("lms")}/teacher/homework/assign`);

  const testing = page.getByRole("button", { name: "Kiểm tra", exact: true });
  await expect(testing).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("Thời gian làm bài (phút)")).toHaveCount(0);
  await testing.click();
  await expect(page.getByLabel("Thời gian làm bài (phút)")).toBeVisible();
  await page.getByRole("button", { name: "Luyện tập", exact: true }).click();
  await expect(page.getByLabel("Thời gian làm bài (phút)")).toHaveCount(0);
});
