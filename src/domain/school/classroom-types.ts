export type ClassroomClusterId = "central" | "east" | "south";

export type ClassroomSchool = {
  id: string;
  name: string;
  logoURL?: string;
  clusterId: ClassroomClusterId;
  principal: string;
  activeStudents: number;
  activeClasses: number;
  completionRate: number;
  averageScore: number;
  overdueAssignments: number;
  flaggedStudents: number;
  /** False when the session bootstrap only contains unit metadata. */
  metricsAvailable?: boolean;
};

export type ClassroomSnapshot = {
  id: string;
  schoolId: string;
  schoolName: string;
  clusterId: ClassroomClusterId;
  className: string;
  gradeLabel: string;
  homeroomTeacher: string;
  studentCount: number;
  activeAssignments: number;
  completionRate: number;
  averageScore: number;
  riskStudents: number;
  competitionPoints: number;
  lastSubmissionAt: string;
  /** False when the session bootstrap only contains class metadata. */
  metricsAvailable?: boolean;
};

export type AssignmentRun = {
  id: string;
  quizId?: string | null;
  quizVersionId?: string | null;
  quizVersionLabel?: string | null;
  title: string;
  subjectLabel: string;
  targetLevel: string;
  activeClasses: number;
  completionRate: number;
  recipientCount?: number;
  submittedCount: number;
  inProgressCount: number;
  needsReviewCount: number;
  dueLabel: string;
  /** ISO times from the teacher list; null = open from creation / no deadline. */
  startAt?: string | null;
  dueAt?: string | null;
  /** training | testing; null when the source does not carry it. */
  kind?: string | null;
};

export type StudentStatus = "ahead" | "steady" | "support";

/** What the class list shows when there is nothing yet; the profile drawer leaves those out. */
export const NO_ASSIGNMENT_LABEL = "Chưa làm bài nào";
export const NO_ATTEMPT_LABEL = "Chưa có lượt làm";
export const NO_UPDATE_LABEL = "Chưa có dữ liệu";
export const DEFAULT_MENTOR_NOTE = "Theo dõi tiến độ học tập theo lớp hiện tại.";

export type ClassroomStudent = {
  id: string;
  name: string;
  schoolId: string;
  schoolName: string;
  classId: string;
  className: string;
  gradeLabel: string;
  avatarSeed: string;
  /** Mã học sinh (studentCode), not the internal id. */
  studentCode?: string;
  /** Tên đăng nhập thật của tài khoản học sinh. */
  username?: string;
  currentAssignment: string;
  currentStage: string;
  progressRate: number;
  /** false when progressRate is only a placeholder (no real per-student data): show "—". */
  hasProgressData?: boolean;
  averageScore: number;
  streakDays: number;
  completedAssignments: number;
  status: StudentStatus;
  /** Added by a teacher and not yet approved by the academic office: no login until then. */
  pendingApproval?: boolean;
  /** The teacher's "Khoá tài khoản" is on (BUG-112). */
  loginDisabled?: boolean;
  /** The teacher reported that this student left; still in the class until the academic office confirms. */
  withdrawalRequested?: boolean;
  withdrawalReason?: string;
  mentorNote: string;
  lastActivity: string;
};

export type InterventionItem = {
  id: string;
  schoolName: string;
  className: string;
  studentName: string;
  issue: string;
  impact: string;
  urgency: "high" | "medium" | "low";
};

export type LeaderboardScope = "class" | "grade" | "school" | "cluster";

export type LeaderboardEntry = {
  id: string;
  name: string;
  schoolName: string;
  className: string;
  score: number;
  completionRate: number;
  momentum: number;
  badge: string;
};

export type LearnerJourneyMilestone = {
  id: string;
  title: string;
  detail: string;
  state: "done" | "current" | "next";
};

export type LearnerJourney = {
  studentId: string;
  strengths: Array<{ label: string; value: number }>;
  focusAreas: string[];
  milestones: LearnerJourneyMilestone[];
  mentorNote: string;
};
