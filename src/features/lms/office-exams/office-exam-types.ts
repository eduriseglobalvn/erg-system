/** Practice exams done in real Word, Excel and PowerPoint. Written here, taken and graded in the ERG Exam desktop app. */
export type OfficeApp = "word" | "excel" | "powerpoint";
export type DraftState = "draft" | "untested" | "failed" | "ready";
export type CheckValue = string | number | boolean;

export type OfficeStep = { id: string; name: string };
export type ResultCheck = { path: string; op?: "ne" | "contains" | "lacks" | "gte" | "lte"; value: CheckValue; hint: string };
/** A rule about the way of working: which buttons, in which order. */
export type StepsCheck = { path: ""; value: null; hint: string; steps: OfficeStep[]; menu?: boolean; noKeys?: boolean };
export type ExamCheck = ResultCheck | StepsCheck;

export type ExamTask = { id: string; skill: string; text: string; help: string; checks: ExamCheck[] };
export type FileRef = { id: string; name: string; size: number };
export type FileKind = "starter" | "answer" | "extra";
export type Suggestion = { path: string; op?: ResultCheck["op"] | null; value: CheckValue; before: string; hint: string };
export type ExamProject = {
  id: string;
  title: string;
  starter: FileRef | null;
  answer: FileRef | null;
  extras: FileRef[];
  tasks: ExamTask[];
  suggestions: Suggestion[];
};

export type TaskTrial = { taskId: string; answerPasses: boolean; starterPasses: boolean; hint: string | null };
export type Trial = { at: string; machine: string; appVersion: string; projects: Array<{ projectId: string; tasks: TaskTrial[] }> };

export type ExamDraftSummary = {
  id: string;
  examId: string;
  title: string;
  app: OfficeApp;
  course: string;
  minutes: number;
  passScore: number;
  projectCount: number;
  taskCount: number;
  state: DraftState;
  publishedAt: string | null;
  /** Students get the exam as it stands now. */
  publishedCurrent: boolean;
  classNames: string[];
  ownerName: string;
  updatedAt: string;
};

export type ExamDraft = ExamDraftSummary & {
  version: number;
  contentVersion: number;
  missing: string[];
  projects: ExamProject[];
  trial: Trial | null;
};

export type ExamInfo = { title: string; app: OfficeApp; course: string; minutes: number; passScore: number };
/** What the teacher edits; files, suggestions and trial results belong to the server. */
export type EditableProject = Pick<ExamProject, "id" | "title" | "tasks">;

export const isStepsCheck = (check: ExamCheck): check is StepsCheck => "steps" in check;

export const APP_META: Record<OfficeApp, { name: string; course: string; extension: string; letter: string }> = {
  word: { name: "Word", course: "Word 2019", extension: ".docx", letter: "W" },
  excel: { name: "Excel", course: "Excel 2019", extension: ".xlsx", letter: "X" },
  powerpoint: { name: "PowerPoint", course: "PowerPoint 2019", extension: ".pptx", letter: "P" },
};

export const STATE_META: Record<DraftState, { label: string; tone: "neutral" | "warning" | "error" | "success" }> = {
  draft: { label: "Nháp", tone: "neutral" },
  untested: { label: "Chưa chạy thử", tone: "warning" },
  failed: { label: "Chạy thử chưa đạt", tone: "error" },
  ready: { label: "Sẵn sàng", tone: "success" },
};

export const EXTRA_TYPES = [".png", ".jpg", ".jpeg", ".gif", ".bmp", ".svg", ".docx", ".dotx", ".xlsx", ".xltx", ".pptx", ".potx", ".thmx", ".txt", ".csv", ".rtf", ".pdf", ".mp3", ".wav", ".mp4", ".wmv", ".glb", ".obj", ".fbx", ".3mf", ".stl", ".ply"];
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export type ExamAssignment = { id: string; classId: string; className: string; examId: string; title: string; taskCount: number; passScore: number; kind: "training" | "testing"; dueAt: string | null; createdAt: string; studentCount: number; submittedCount: number; passedCount: number };

export type ExamStudentProgress = { studentId: string; studentName: string; attemptCount: number; countedScore: number | null; passed: boolean | null; lastSubmittedAt: string | null; late: boolean | null; retakeGranted: boolean };

export type ExamProgress = { assignment: ExamAssignment; students: ExamStudentProgress[] };

export type ExamTaskResult = { taskId: string; projectIndex: number; taskIndex: number; skill: string | null; text: string; correct: boolean; reason: string | null };

export type ExamAttempt = { id: string; submittedAt: string; durationSeconds: number; score: number; passed: boolean; correctCount: number; taskCount: number; late: boolean; tasks: ExamTaskResult[]; fileSize: number | null };
