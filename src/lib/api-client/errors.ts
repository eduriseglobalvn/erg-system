export const AUTH_SESSION_REPLACED = "AUTH_SESSION_REPLACED";
export const AUTH_SESSION_REPLACED_EVENT = "erg-auth-session-replaced";
export const AUTH_SESSION_INVALID_EVENT = "erg-auth-session-invalid";
export const AUTH_REAUTH_REQUIRED_EVENT = "erg-auth-reauth-required";
export const ACCOUNT_DISABLED = "ACCOUNT_DISABLED";
export const ACCOUNT_DISABLED_EVENT = "erg-auth-account-disabled";
export const AUTHZ_VERSION_CHANGED = "AUTHZ_VERSION_CHANGED";
export const AUTHORIZATION_CHANGED_EVENT = "erg-auth-authorization-changed";
/** Fired after an API call returns 403: the session hook re-reads permissions and workspaces from the server. */
export const SESSION_REFRESH_REQUESTED_EVENT = "erg-auth-session-refresh-requested";
export const FORBIDDEN_MESSAGE = "Bạn không có quyền thực hiện thao tác này";

/** The student portal and its quiz player live under /student. */
export function onStudentScreen(): boolean {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/student");
}

/**
 * The Vietnamese wording of errors, filled in by student-error-text.ts once it is loaded.
 * It is a chunk of its own: the table of messages must not weigh on the shell every role downloads.
 */
export const studentErrorWording: {
  message: ((message: string, status: number) => string) | null;
  text: ((error: unknown, fallback: string) => string) | null;
} = { message: null, text: null };

let wordingRequest: Promise<unknown> | null = null;
/** Fetches the wording; called when a student screen is entered, so it is there before the first error. */
export function loadStudentErrorWording(): void {
  if (studentErrorWording.message) return;
  wordingRequest ??= import("@/lib/api-client/student-error-text").then(
    (wording) => {
      studentErrorWording.message = wording.vietnameseErrorMessage;
      studentErrorWording.text = wording.studentErrorText;
    },
    () => {
      wordingRequest = null;
    },
  );
}
if (onStudentScreen()) loadStudentErrorWording();

export class ApiClientError extends Error {
  code: string;
  status: number;
  details?: unknown;
  requestId?: string;
  /** The text as the server or the client code wrote it; `message` is what the person reads. Match on this one. */
  serverMessage: string;

  constructor(message: string, code: string, status: number, details?: unknown, requestId?: string) {
    // A student never reads the server's English: every error made on a student screen is worded in Vietnamese here.
    super(onStudentScreen() ? (studentErrorWording.message?.(message, status) ?? message) : message);
    if (onStudentScreen()) loadStudentErrorWording();
    this.serverMessage = message;
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }
}

/** Copies a numeric `Retry-After` header (429/423 lockouts) into error details as `retryAfterSeconds`. */
export function withRetryAfter(details: unknown, response: Response): unknown {
  const seconds = Number(response.headers.get("Retry-After"));
  if (!Number.isFinite(seconds) || seconds <= 0) return details;
  if (details === undefined || details === null) return { retryAfterSeconds: seconds };
  // The backend's usual envelope (`errors: "CODE"`) gives a bare code string here.
  if (typeof details === "string") return { code: details, retryAfterSeconds: seconds };
  return typeof details === "object" && !Array.isArray(details) ? { retryAfterSeconds: seconds, ...details } : details;
}

/** Longest Retry-After (seconds) the client waits out by itself before retrying a read once. */
export const RATE_LIMIT_AUTO_RETRY_MAX_SECONDS = 10;

export function isForbiddenError(error: unknown): boolean {
  return (error as { status?: number } | null)?.status === 403;
}

/** User-facing text for a 429 the client did not absorb; undefined for any other error. */
export function rateLimitMessage(error: unknown): string | undefined {
  const candidate = error as { status?: number; details?: { retryAfterSeconds?: unknown } } | null;
  if (candidate?.status !== 429) return undefined;
  const seconds = candidate.details?.retryAfterSeconds;
  return typeof seconds === "number" && seconds > 0
    ? `Hệ thống đang đông, vui lòng thử lại sau ${Math.ceil(seconds)} giây`
    : "Hệ thống đang đông, vui lòng thử lại sau ít phút";
}

export function createRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
