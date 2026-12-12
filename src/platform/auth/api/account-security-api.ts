import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import type { TeacherAccountLifecycle } from "@/platform/auth/types/account-lifecycle";
import type { TeacherAccount } from "@/platform/auth/types/auth-types";

export type UpdateMyTeacherProfileInput = {
  fullName: string;
  phone: string;
  title?: string;
  bio?: string;
};

export type RecoveryEmailChallenge = {
  challengeId: string;
  maskedEmail: string;
  expiresAt: string;
  retryAfterSeconds: number;
};

export type RecoveryEmailVerification = {
  verified: boolean;
  lifecycle?: TeacherAccountLifecycle;
};

export type PasswordChangeResult = {
  lifecycle?: TeacherAccountLifecycle;
  revokedSessions?: number;
};

export function updateMyTeacherProfile(input: UpdateMyTeacherProfileInput) {
  return apiRequest<TeacherAccount>(API_ENDPOINTS.account.me, {
    portal: "lms",
    method: "PATCH",
    body: JSON.stringify({
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      job_title: optionalTrim(input.title),
      bio: optionalTrim(input.bio),
    }),
  });
}

export function requestRecoveryEmailChallenge(recoveryEmail: string) {
  return apiRequest<RecoveryEmailChallenge>(API_ENDPOINTS.account.recoveryChallenges, {
    portal: "lms",
    method: "POST",
    body: JSON.stringify({ recoveryEmail: recoveryEmail.trim().toLowerCase() }),
  });
}

export function verifyRecoveryEmailChallenge(input: { challengeId: string; otp: string }) {
  return apiRequest<RecoveryEmailVerification>(API_ENDPOINTS.account.recoveryVerify, {
    portal: "lms",
    method: "POST",
    body: JSON.stringify({ challengeId: input.challengeId, otp: input.otp.trim() }),
  });
}

// A student's session token lives under the "elearning" portal, so the student portal passes it.
export function changeMyPassword(
  input: { currentPassword: string; newPassword: string },
  portal: "lms" | "lcms" | "elearning" = "lms",
) {
  return apiRequest<PasswordChangeResult>(API_ENDPOINTS.account.password, {
    portal,
    method: "PUT",
    body: JSON.stringify({ old_password: input.currentPassword, new_password: input.newPassword }),
  });
}

type AvatarPortal = "lms" | "lcms" | "elearning";

/** The signed-in account's avatar URL as the server stores it ("" when none). */
export async function fetchMyAvatarUrl(portal?: AvatarPortal) {
  const me = await apiRequest<{ avatarUrl?: string | null; avatar_url?: string | null }>(API_ENDPOINTS.account.me, { portal });
  return me.avatarUrl ?? me.avatar_url ?? "";
}

/** Uploads an already cropped image; the server checks and re-encodes it and returns the new URL. */
export async function uploadMyAvatar(image: Blob, portal?: AvatarPortal) {
  const body = new FormData();
  body.append("avatar", image, "avatar.jpg");
  const result = await apiRequest<{ avatarUrl: string }>(API_ENDPOINTS.account.avatar, { portal, method: "POST", body });
  return result.avatarUrl;
}

export function removeMyAvatar(portal?: AvatarPortal) {
  return apiRequest<unknown>(API_ENDPOINTS.account.avatar, { portal, method: "DELETE" });
}

function optionalTrim(value?: string) {
  const normalized = value?.trim();
  return normalized || undefined;
}
