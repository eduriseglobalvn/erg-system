import { useQuery } from "@tanstack/react-query";

import type { EditableProject, ExamAssignment, ExamAttempt, ExamDraft, ExamDraftSummary, ExamInfo, ExamProgress, FileKind } from "@/features/lms/office-exams/office-exam-types";
import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

const lms = { portal: "lms" } as const;
const paths = API_ENDPOINTS.lms;

export const officeExamKeys = {
  root: ["lms", "office-exams"] as const,
  list: () => [...officeExamKeys.root, getAuthScope("lms"), "list"] as const,
  draft: (id: string) => [...officeExamKeys.root, getAuthScope("lms"), "draft", id] as const,
  results: (...of: string[]) => [...officeExamKeys.root, getAuthScope("lms"), "results", ...of] as const,
};

export const useOfficeExamsQuery = () =>
  useQuery({ queryKey: officeExamKeys.list(), queryFn: ({ signal }) => apiRequest<ExamDraftSummary[]>(paths.practiceDrafts, { ...lms, signal }) });

export const loadOfficeExam = (id: string, signal?: AbortSignal) => apiRequest<ExamDraft>(paths.practiceDraft(id), { ...lms, signal });

export const createOfficeExam = (info: ExamInfo) => apiRequest<ExamDraft>(paths.practiceDrafts, { ...lms, method: "POST", body: JSON.stringify(info) });

export const saveOfficeExam = (id: string, body: Omit<ExamInfo, "app"> & { version: number; projects: EditableProject[] }) =>
  apiRequest<ExamDraft>(paths.practiceDraft(id), { ...lms, method: "PUT", body: JSON.stringify(body) });

export const deleteOfficeExam = (id: string) => apiRequest<null>(paths.practiceDraft(id), { ...lms, method: "DELETE" });

export const uploadExamFile = (id: string, projectId: string, kind: FileKind, file: File) =>
  apiRequest<ExamDraft>(paths.practiceDraftUpload(id, projectId, kind, file.name), {
    ...lms,
    method: "PUT",
    body: file,
    headers: { "Content-Type": "application/octet-stream" },
    timeoutMs: 180_000,
  });

export const deleteExamFile = (id: string, fileId: string) => apiRequest<ExamDraft>(paths.practiceDraftFile(id, fileId), { ...lms, method: "DELETE" });

export const downloadExamFile = (id: string, fileId: string) => apiRequest<Blob>(paths.practiceDraftFile(id, fileId), { ...lms, responseType: "blob", timeoutMs: 180_000 });

export const publishOfficeExam = (id: string) => apiRequest<ExamDraft>(paths.practiceDraftPublish(id), { ...lms, method: "POST" });

export type GiveExamInput = { classIds: string[]; exam: ExamDraftSummary; kind: "training" | "testing"; dueAt: string };

export const giveOfficeExam = ({ classIds, exam, kind, dueAt }: GiveExamInput) =>
  apiRequest<unknown>(paths.practiceAssignments, {
    ...lms,
    method: "POST",
    body: JSON.stringify({ classIds, examId: exam.examId, examTitle: exam.title, title: exam.title, app: exam.app, taskCount: exam.taskCount, passScore: exam.passScore, kind, dueAt }),
  });

/** Every class this teacher gave a practical exam to; the caller picks those of one exam. */
export const useExamAssignmentsQuery = () =>
  useQuery({ queryKey: officeExamKeys.results(), queryFn: ({ signal }) => apiRequest<ExamAssignment[]>(paths.practiceAssignments, { ...lms, signal }) });

export const useExamProgressQuery = (assignmentId: string | undefined) =>
  useQuery({
    enabled: Boolean(assignmentId),
    queryKey: officeExamKeys.results(assignmentId ?? ""),
    queryFn: ({ signal }) => apiRequest<ExamProgress>(paths.practiceProgress(assignmentId ?? ""), { ...lms, signal }),
  });

export const useExamAttemptsQuery = (assignmentId: string, studentId: string) =>
  useQuery({ queryKey: officeExamKeys.results(assignmentId, studentId), queryFn: ({ signal }) => apiRequest<ExamAttempt[]>(paths.practiceStudentAttempts(assignmentId, studentId), { ...lms, signal }) });

export const allowRetake = (assignmentId: string, studentId: string) => apiRequest<unknown>(paths.practiceRetake(assignmentId, studentId), { ...lms, method: "POST" });

export const downloadAttemptFiles = (assignmentId: string, attemptId: string) => apiRequest<Blob>(paths.practiceAttemptFiles(assignmentId, attemptId), { ...lms, responseType: "blob", timeoutMs: 180_000 });
