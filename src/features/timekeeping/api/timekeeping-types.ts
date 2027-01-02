import type { components } from "@/lib/api/generated/erg-openapi";

type Schemas = components["schemas"];

export type ClockView = Schemas["ClockView"];
export type TodayView = Schemas["TodayView"];
export type SiteView = Schemas["SiteView"];
export type PunchView = Schemas["PunchView"];
export type PunchResult = Schemas["PunchResult"];
export type MonthView = Schemas["MonthView"];
export type MonthDayView = Schemas["MonthDayView"];
export type DayDetailView = Schemas["DayDetailView"];
export type DayPunchView = Schemas["DayPunchView"];
export type DayStatus = NonNullable<Schemas["MonthDayView"]["status"]>;
export type TimingExcuse = NonNullable<Schemas["MonthDayView"]["excuse"]>;

export type RequestCommand = Schemas["RequestCommand"];
export type RequestView = Schemas["RequestView"];
export type RequestPage = Schemas["RequestPage"];
export type RequestType = NonNullable<RequestView["type"]>;
export type LeaveKind = NonNullable<RequestView["leaveKind"]>;
export type LeavePreview = Schemas["LeavePreview"];
export type ExplanationContext = Schemas["ExplanationContext"];

export type ApprovalPage = Schemas["ApprovalPage"];
export type ApprovalItem = Schemas["ApprovalItem"];
export type ApprovalDetail = Schemas["ApprovalDetail"];
export type ApprovalComment = Schemas["ApprovalComment"];
export type BulkApproveCommand = Schemas["BulkApproveCommand"];
export type BulkApproveResult = Schemas["BulkApproveResult"];

export type DayRecord = Schemas["DayRecord"];
export type DayCorrectionCommand = Schemas["DayCorrectionCommand"];
export type PunchAttemptCommand = Schemas["PunchAttemptCommand"];

export type TodayPerson = Omit<Schemas["TodayPerson"], "name" | "schoolId" | "firstIn" | "lastOut" | "periodNote"> & { name?: string | null; schoolId?: string | null; firstIn?: string | null; lastOut?: string | null; periodNote?: Schemas["TodayPerson"]["periodNote"] | null };
export type PunchReminder = Omit<Schemas["PunchReminder"], "punchedInAt"> & { punchedInAt?: string | null };
export type TodayDashboard = Omit<Schemas["TodayDashboard"], "people" | "reminders"> & { people?: readonly TodayPerson[]; reminders?: readonly PunchReminder[] };
export type Timesheet = Schemas["Timesheet"];
export type TimesheetRow = Schemas["TimesheetRow"];
export type TimesheetAll = Schemas["TimesheetAll"];
export type TimesheetAllRow = Schemas["TimesheetAllRow"];
export type TimesheetSchool = Schemas["TimesheetSchool"];
export type TimesheetSchoolPart = Schemas["TimesheetSchoolPart"];
export type ActionItem = Schemas["ActionItem"];
export type RecentPunch = Schemas["RecentPunch"];
export type PunchReviewCommand = Schemas["PunchReviewCommand"];
export type PeriodLockView = Schemas["PeriodLockView"];
export type RemindResult = Schemas["RemindResult"];

export type SiteConfig = Schemas["SiteConfig"];
export type SiteCommand = Schemas["SiteCommand"];
export type ShiftConfig = Schemas["ShiftConfig"];
export type ShiftCommand = Schemas["ShiftCommand"];
export type CompanySettings = Schemas["CompanySettings"];
export type CompanyPolicy = Schemas["CompanyPolicy"];
export type CompanySettingsCommand = Schemas["CompanySettingsCommand"];
export type HolidayConfig = Schemas["HolidayConfig"];
export type HolidayCommand = Schemas["HolidayCommand"];
export type HolidayKind = NonNullable<HolidayConfig["kind"]>;
export type HolidayPayMode = NonNullable<HolidayConfig["payMode"]>;
export type HolidayTeachingAction = NonNullable<HolidayConfig["teachingAction"]>;
export type HolidayImportPreview = Schemas["HolidayImportPreview"];
export type HolidayImportPreviewRow = Schemas["HolidayImportPreviewRow"];
export type HolidayImportRow = Schemas["HolidayImportRow"];
export type HolidayImportResult = Schemas["HolidayImportResult"];
export type SaturdayModeView = Schemas["SaturdayModeView"];
export type SaturdayMode = NonNullable<SaturdayModeView["mode"]>;
export type RemoteRuleConfig = Schemas["RemoteRuleConfig"];
export type RemoteRuleCommand = Schemas["RemoteRuleCommand"];

export type PunchDirection = "IN" | "OUT";
export type ApprovalBox = "MINE" | "DONE" | "ALL";

/** Fields of the multipart punch body. The server ignores any client-side clock, so none is sent. */
export type PunchInput = {
  direction: PunchDirection;
  lat?: number;
  lng?: number;
  accuracyM?: number;
  mockReported?: boolean;
  reason?: string;
  photo?: Blob;
};

/** Error `code` values the backend puts in the error body (ApiClientError.code). */
export const TIMEKEEPING_ERROR_CODES = [
  "FACE_CONSENT_REQUIRED",
  "FACE_REQUIRED",
  "IDEMPOTENCY_KEY_REQUIRED",
  "INVALID_PHOTO",
  "PUNCH_REJECTED",
  "OUTSIDE_PUNCH_WINDOW",
  "PERIOD_LOCKED",
  "EXPLANATION_WINDOW_OPEN",
  "NO_APPROVER",
  "REQUEST_OVERLAP",
  "REMIND_TOO_SOON",
  "INSUFFICIENT_BALANCE", // approval side (bulk approve)
  "INSUFFICIENT_LEAVE", // teacher request submit
  "EXPLANATION_LIMIT",
  "EXPLANATION_WINDOW",
  "STALE_SETTINGS",
  "SHIFT_REPLACED",
  "HOLIDAY_EXISTS",
  "HOLIDAY_AFFECTS_PAST_PERIODS",
] as const;

export type TimekeepingErrorCode = (typeof TIMEKEEPING_ERROR_CODES)[number];

export function timekeepingErrorCode(error: unknown): TimekeepingErrorCode | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return TIMEKEEPING_ERROR_CODES.find((known) => known === code);
}

/** No answer from the server (offline, aborted, timed out): it may or may not have acted. */
export function noAnswer(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status !== "number" || status === 0 || status === 408;
}

// The extra punch at school (#584). The server sends every field of these; the contract only marks them optional.
export type SchoolSlot = Required<Schemas["SchoolSlot"]>;
export type SchoolAssignment = Omit<Required<Schemas["SchoolAssignment"]>, "slots"> & { slots: readonly SchoolSlot[] };
export type SchoolAssignmentStatus = SchoolAssignment["status"];
export type SchoolAssignmentCommand = Required<Schemas["SchoolAssignmentCommand"]>;
export type SchoolCandidate = Required<Schemas["SchoolCandidate"]>;
export type SchoolPeriodOptions = { hasSite: boolean; slots: readonly SchoolSlot[] };
export type SchoolPunchToday = Schemas["SchoolPunchToday"];
export type SchoolPunchCommand = Schemas["SchoolPunchCommand"];
export type SchoolPunchResult = Schemas["SchoolPunchResult"];
export type SchoolPunchRow = Schemas["SchoolPunchRow"];
export type SchoolPunchRows = Schemas["SchoolPunchRows"];
