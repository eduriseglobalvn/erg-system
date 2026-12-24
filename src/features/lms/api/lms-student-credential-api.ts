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

/** Temporary lockout after a burst of wrong passwords; `lockedUntil` is absent when not locked. */
/** `disabled`: the teacher turned the account off; unlocking turns it back on. */
export type StudentLoginLock = { studentId: string; locked: boolean; lockedUntil?: string | null; disabled?: boolean };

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

/** Turns the account off and signs the student out everywhere until a teacher unlocks it. */
export async function disableStudentLogin(input: StudentLoginInput): Promise<StudentLoginLock> {
  const response = await apiRequest<StudentLoginLock>(
    API_ENDPOINTS.lms.studentLoginDisable(input.classId, input.studentId),
    { method: "POST", portal: input.portal },
  );
  return validateResponse(response, isLoginLock, "lms.student.login-disable");
}

/** ACTIVE/IDLE hold one of the student's slots (IDLE frees itself after 2h); PENDING waits for the teacher; APPROVED may sign in once. */
export type StudentDeviceStatus = "ACTIVE" | "IDLE" | "PENDING" | "APPROVED";
export type StudentDevice = { deviceId: string; deviceName?: string | null; status: StudentDeviceStatus; lastActiveAt?: string | null };
export type StudentDevices = { studentId: string; limit: number; devices: StudentDevice[] };

const isStudentDevices = (value: unknown): value is StudentDevices =>
  isObject(value) && isNonEmptyString(value.studentId) && typeof value.limit === "number" && Array.isArray(value.devices)
  && value.devices.every((device) => isObject(device) && isNonEmptyString(device.deviceId) && isNonEmptyString(device.status));

export async function getStudentDevices(input: StudentLoginInput): Promise<StudentDevices> {
  const response = await apiRequest<StudentDevices>(API_ENDPOINTS.lms.studentDevices(input.classId, input.studentId), { portal: input.portal });
  return validateResponse(response, isStudentDevices, "lms.student.devices");
}

/** Signs the device out and frees its slot. */
export async function removeStudentDevice(input: StudentLoginInput & { deviceId: string }): Promise<StudentDevices> {
  const response = await apiRequest<StudentDevices>(
    API_ENDPOINTS.lms.studentDevice(input.classId, input.studentId, input.deviceId),
    { method: "DELETE", portal: input.portal },
  );
  return validateResponse(response, isStudentDevices, "lms.student.device-remove");
}

/** Lets a device refused at the limit sign in once. */
export async function approveStudentDevice(input: StudentLoginInput & { deviceId: string }): Promise<StudentDevices> {
  const response = await apiRequest<StudentDevices>(
    API_ENDPOINTS.lms.studentDeviceApprove(input.classId, input.studentId, input.deviceId),
    { method: "POST", portal: input.portal },
  );
  return validateResponse(response, isStudentDevices, "lms.student.device-approve");
}
