import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { isNonEmptyString, isObject, validateResponse } from "@/lib/validate-response";

export type StudentCredentialReset = { studentId: string; username: string; password: string };

const isCredentialReset = (value: unknown): value is StudentCredentialReset =>
  isObject(value) && isNonEmptyString(value.studentId) && isNonEmptyString(value.username) && isNonEmptyString(value.password);

/** Reissues a student's password; the new one comes back in this response only. `portal` is the caller's workspace. */
export async function resetStudentCredential(input: {
  classId: string;
  portal: "lms" | "lcms";
  studentId: string;
}): Promise<StudentCredentialReset> {
  const response = await apiRequest<StudentCredentialReset>(
    API_ENDPOINTS.lms.studentCredentialReset(input.classId, input.studentId),
    { method: "POST", portal: input.portal },
  );
  return validateResponse(response, isCredentialReset, "lms.student.credential-reset");
}

/** Temporary lockout after 5 wrong passwords; `lockedUntil` is absent when not locked. */
export type StudentLoginLock = { studentId: string; locked: boolean; lockedUntil?: string | null };

const isLoginLock = (value: unknown): value is StudentLoginLock =>
  isObject(value) && isNonEmptyString(value.studentId) && typeof value.locked === "boolean"
  && (value.lockedUntil == null || typeof value.lockedUntil === "string");

type StudentLoginInput = { classId: string; portal: "lms" | "lcms"; studentId: string };

export async function getStudentLoginLock(input: StudentLoginInput): Promise<StudentLoginLock> {
  const response = await apiRequest<StudentLoginLock>(
    API_ENDPOINTS.lms.studentLoginLock(input.classId, input.studentId),
    { portal: input.portal },
  );
  return validateResponse(response, isLoginLock, "lms.student.login-lock");
}

/** Lifts the lockout; the student keeps the current password and sessions. */
export async function unlockStudentLogin(input: StudentLoginInput): Promise<StudentLoginLock> {
  const response = await apiRequest<StudentLoginLock>(
    API_ENDPOINTS.lms.studentLoginUnlock(input.classId, input.studentId),
    { method: "POST", portal: input.portal },
  );
  return validateResponse(response, isLoginLock, "lms.student.login-unlock");
}
