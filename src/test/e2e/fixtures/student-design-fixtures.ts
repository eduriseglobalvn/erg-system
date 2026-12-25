// Sample student of the design canvas (Nguyen Minh Anh, 7A). Numbers copied from docs/design/student-portal/source/*.html.
// Rows 5-10 of the class board and the minXp of non-Dong tiers are NOT in the sources we parsed: placeholders, marked below.
export const DESIGN_NOW = "2026-11-12T16:00:00+07:00";
/** Clock of the level-up artboards H16/H16m (Monday after the week closes). */
export const LEVEL_UP_NOW = "2026-11-16T07:00:00+07:00";

// Assignment board of the canvas (H10/H09/H11 sources + gen-tabs.js): 4 todo, 5 handed in, 2 overdue. Dates are +07:00.
const asg = (id: string, o: Record<string, unknown>) => ({
  id, quizId: `quiz-${id}`, status: "not_started", scorePercent: null, submittedAt: null, answeredCount: null, score: null, maxScore: null,
  attemptCount: 0, onTime: null, minutesBeforeDue: null, xpReward: 0, closed: false, handedIn: false, kind: "PRACTICE", teacherName: "cô Trần Thị Hạnh", ...o,
});
const done = (id: string, title: string, subjectName: string, q: number, at: string, before: number, pct: number, score: number, max: number, tries: number, kind = "PRACTICE") =>
  asg(id, { title, subjectName, questionCount: q, totalQuestions: q, status: "submitted", handedIn: true, submittedAt: at, dueAt: new Date(Date.parse(at) + before * 60_000).toISOString(), scorePercent: pct, score, maxScore: max, attemptCount: tries, onTime: true, minutesBeforeDue: before, kind });
export const assignments = [
  asg("a1", { title: "Luyện tập: Phương trình bậc nhất một ẩn", subjectName: "Toán", questionCount: 20, totalQuestions: 20, estimatedMinutes: 15, status: "in_progress", answeredCount: 12, dueAt: "2026-11-12T20:00:00+07:00", xpReward: 50, attemptCount: 1 }),
  asg("a2", { title: "Kiểm tra 15 phút: Đơn thức", subjectName: "Toán", questionCount: 10, totalQuestions: 10, estimatedMinutes: 15, kind: "TEST", dueAt: "2026-11-12T20:00:00+07:00", xpReward: 40 }),
  asg("a3", { title: "Trắc nghiệm: Từ loại tiếng Việt", subjectName: "Ngữ văn", questionCount: 10, totalQuestions: 10, dueAt: "2026-11-13T21:00:00+07:00", xpReward: 30 }),
  asg("a4", { title: "Unit 4 · Vocabulary quiz", subjectName: "Tiếng Anh", questionCount: 25, totalQuestions: 25, estimatedMinutes: 10, dueAt: "2026-11-16T20:00:00+07:00", xpReward: 25 }),
  done("d1", "Unit 4 · Vocabulary quiz", "Tiếng Anh", 20, "2026-11-11T20:14:00+07:00", 5760, 95, 95, 100, 1),
  done("d2", "Luyện tập: Phương trình bậc nhất", "Toán", 22, "2026-11-10T19:02:00+07:00", 60, 72.5, 72.5, 100, 2),
  done("d3", "Trắc nghiệm: Từ loại tiếng Việt", "Ngữ văn", 25, "2026-11-09T21:40:00+07:00", 20, 68, 6.8, 10, 1),
  done("d4", "KHTN: Nguyên tử và phân tử", "KHTN", 25, "2026-11-08T15:30:00+07:00", 2880, 52, 13, 25, 1),
  done("d5", "Kiểm tra 15 phút: Đơn thức", "Toán", 20, "2026-11-07T08:15:00+07:00", 5, 45, 45, 100, 1, "TEST"),
  asg("o1", { title: "KHTN: Nguyên tử và phân tử", subjectName: "KHTN", teacherName: "thầy Lê Văn Nam", questionCount: 25, totalQuestions: 25, dueAt: "2026-11-10T21:00:00+07:00", xpReward: 30 }),
  asg("o2", { title: "Kiểm tra 15 phút: Phân số", subjectName: "Toán", kind: "TEST", questionCount: 10, totalQuestions: 10, dueAt: "2026-11-07T08:00:00+07:00", closed: true }),
];

export const dashboard = {
  tenantId: "tenant-smoke",
  viewer: { userId: "elearning-smoke-user", tenantId: "tenant-smoke", accountType: "STUDENT", accessLevel: "LEARNER" },
  profile: {
    userId: "elearning-smoke-user", studentId: "student-smoke", studentCode: "STU-001", fullName: "Nguyễn Minh Anh",
    email: "minhanh@example.test", schoolId: "school-smoke", academicClassId: "7A", status: "ACTIVE",
    updatedAt: "2026-11-12T00:00:00Z", leaderboardEnabled: true,
  },
  summary: {
    enrolledCourseCount: 1, activeAssignmentCount: 3, pendingActionCount: 3, generatedAt: DESIGN_NOW,
    scoreSummary: { completedAttemptCount: 9, attemptedAssignmentCount: 9, passedAttemptCount: 8, averagePercent: 72.5, bestPercent: 95 },
  },
  courses: [], assignments, nextActions: [], announcements: [],
};

const row = (rank: number, studentName: string, xp: number, streakDays: number, extra: object = {}) => ({
  rank, studentId: `s-${rank}`, studentName, xp, streakDays, rankChange: 0, isViewer: false, rankDelta: 0,
  submittedInPeriod: 2, xpToday: 0, tierKey: "dong", division: 2, frameKey: "dong", hidden: false, lp: Math.max(0, xp - 100), standing: xp, ...extra,
});

// Week board: top rows copied from H08 / H03b (gen-mobile.js); ranks 11-32 are filler (the canvas shows "Hiện 10 / 32").
const WEEK: [string, number, number, number, string][] = [
  ["Khánh Thy", 512, 15, 0, "dong"], ["Đức Huy", 486, 9, 0, "dong"], ["Gia Bảo", 420, 6, 0, "dong"], ["Minh Anh", 380, 12, 2, "dong"],
  ["Thảo Linh", 362, 9, -1, "vang"], ["Quang Hải", 318, 4, 3, "vang"], ["Ngọc Vy", 296, 15, 0, "bac"], ["Tuấn Kiệt", 241, 2, -2, "dong"],
  ["Phương Anh", 198, 5, 1, "dong"], ["Bảo Ngọc", 150, 1, 0, "dong"],
];
const weekEntries = [
  ...WEEK.map(([name, xp, streak, delta, tierKey], i) => row(i + 1, name, xp, streak, {
    isViewer: i === 3, rankDelta: delta, rankChange: delta, tierKey, frameKey: tierKey, xpToday: i === 1 ? 120 : 0,
  })),
  ...Array.from({ length: 22 }, (_, i) => row(11 + i, `Bạn lớp ${11 + i}`, 140 - 6 * i, 1)),
];

export const leaderboard = {
  classId: "class-7a", className: "7A", enabled: true, period: "WEEK", scope: "CLASS",
  // Canvas countdown "2 ngày 14 giờ 32 phút" contradicts its own week label (10/11-16/11) and clock; the label wins, countdown is reported as a design inconsistency.
  periodEndsAt: "2026-11-16T23:59:59+07:00", viewerHidden: false,
  me: { rank: 4, size: 32, xp: 380, gradeRank: 12, gradeSize: 128, xpToNextRank: 40, nextRankName: "Gia Bảo" },
  entries: weekEntries,
};

const TIER_KEYS = ["go", "sat", "dong", "bac", "vang", "bk", "lb", "kc", "ct"]; // = src/domain/student-tier/tiers TIER_KEYS

// "Rank của bạn" of the canvas sample: Bạc 3 · 47 XP, #12 / 128 in khối 7, shield for 2 more hand-ins.
export const myRank = {
  tierKey: "bac", division: 3, lp: 47, inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0, seriesGames: 3, challenger: false, grandmaster: false, gradeRank: 12, gradeSize: 128, shieldRemaining: 2, placementRemaining: 0, placementWins: 0, nextReset: null, events: [],
  season: { key: "2026-2027", label: "Mùa 2026–2027", startsOn: "2026-09-01", endsOn: "2027-08-31" },
  recentChanges: [
    { id: "c3", delta: 17, reasons: [{ reason: "ACCURACY", delta: 17 }], assignmentId: "d1", assignmentTitle: "Unit 4 · Vocabulary quiz", at: "2026-11-11T20:14:00+07:00", lpAfter: 47, tierKey: "bac", division: 3, kind: "SUBMIT", run: null, correctCount: null, questionCount: null, retryPct: null, tierPct: null },
    { id: "c2", delta: -30, reasons: [{ reason: "RUSHED", delta: -10 }, { reason: "LATE", delta: -20 }], assignmentId: "d4", assignmentTitle: "KHTN: Nguyên tử và phân tử", at: "2026-11-08T15:30:00+07:00", lpAfter: 30, tierKey: "bac", division: 3, kind: "SUBMIT", run: null, correctCount: null, questionCount: null, retryPct: null, tierPct: null },
    { id: "c1", delta: -30, reasons: [{ reason: "MISSED", delta: -30 }], assignmentId: "o2", assignmentTitle: "Kiểm tra 15 phút: Phân số", at: "2026-11-07T08:00:00+07:00", lpAfter: 60, tierKey: "bac", division: 3, kind: "SUBMIT", run: null, correctCount: null, questionCount: null, retryPct: null, tierPct: null },
  ],
  pendingMove: null,
};

// "Bảng rank khối": filler names, ordered by tier, division then XP as the server sends it.
const RANK_ROWS: [string, string, number | null, number][] = [
  ["Khánh Thy", "ct", null, 412], ["Đức Huy", "ct", null, 268], ["Gia Bảo", "kc", 1, 80], ["Thảo Linh", "kc", 3, 35], ["Quang Hải", "bk", 2, 66],
  ["Ngọc Vy", "vang", 1, 90], ["Lan Chi", "vang", 4, 12], ["Tuấn Kiệt", "bac", 1, 75], ["Phương Anh", "bac", 2, 40], ["Bảo Ngọc", "bac", 2, 18], ["Hoàng Minh", "bac", 3, 52],
  ["Nguyễn Minh Anh", "bac", 3, 47],
];
export const gradeRankBoard = RANK_ROWS.map(([name, tierKey, division, lp], i) => ({
  rank: i + 1, studentId: `g-${i + 1}`, name, tierKey, division, lp, challenger: tierKey === "ct", grandmaster: false, isViewer: name === "Nguyễn Minh Anh", frameKey: tierKey, schoolName: null, className: `7A${(i % 3) + 1}`,
}));
/** Cao thủ khối 7 across schools; the viewer (Bạc 3) is appended below them. */
export const masterRankBoard = [
  ...gradeRankBoard.filter((row) => row.tierKey === "ct").map((row, i) => ({ ...row, rank: i + 1, schoolName: ["THCS Nguyễn Du", "THCS Lê Lợi"][i % 2] })),
  ...gradeRankBoard.filter((row) => row.isViewer).map((row) => ({ ...row, schoolName: "THCS Nguyễn Du" })),
];

export const myFrames = {
  selected: "dong",
  frames: TIER_KEYS.map((tierKey) => ({ tierKey, unlocked: ["go", "sat", "dong", "bk"].includes(tierKey), unlockedAt: tierKey === "dong" ? "2026-09-07" : null, schoolYear: tierKey === "bk" ? "hè 2026" : "2026-2027" })),
};

/** Leaderboard variant by request input: the period tabs switch WEEK / MONTH / TERM on the same rows. */
export const leaderboardFor = (period: string | undefined) => ({ ...leaderboard, period: period ?? "WEEK" });

/** GraphQL operationName -> response `data`. Anything absent falls through to the shared smoke network. */
export const graphQlFixtures: Record<string, unknown> = {
  ElearningStudentDashboard: { elearning: { studentDashboard: dashboard } },
  ElearningMyRank: { elearning: { myRank } },
  ElearningMyRankHistory: { elearning: { myRankHistory: { changes: myRank.recentChanges } } },
  ElearningGradeRankBoard: { elearning: { gradeRankBoard } },
  ElearningMasterRankBoard: { elearning: { masterRankBoard } },
  ElearningMyFrames: { elearning: { myFrames } },
};
