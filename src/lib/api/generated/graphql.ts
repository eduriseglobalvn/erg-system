/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** questionIndex is 1-based. questionPrompt and studentAnswerText are what the student saw; the correct answer is added server-side. */
export type AskTeacherAboutQuestionInput = {
  readonly assignmentId: string;
  readonly attachmentIds?: ReadonlyArray<string> | null | undefined;
  readonly idempotencyKey: string;
  readonly message: string;
  readonly questionIndex: number;
  readonly questionPrompt?: string | null | undefined;
  readonly studentAnswerText?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type AttendanceWorkspaceInput = {
  readonly classId: string;
  readonly from?: string | null | undefined;
  readonly schoolId?: string | null | undefined;
  readonly subjectId: string;
  readonly tenantId?: string | null | undefined;
  readonly to?: string | null | undefined;
};

export type ChatCreateGroupInput = {
  readonly memberIds: ReadonlyArray<string | number>;
  readonly tenantId?: string | null | undefined;
  readonly title: string;
};

/** context: JSON object with device information */
export type ChatCreateSupportInput = {
  readonly attachmentIds?: ReadonlyArray<string> | null | undefined;
  readonly body?: string | null | undefined;
  readonly context?: string | null | undefined;
  readonly idempotencyKey: string;
  readonly tenantId?: string | null | undefined;
};

/** scope: CLASS, SCHOOL or TENANT (scopeId is ignored for TENANT) */
export type ChatHandleReportInput = {
  readonly action: string;
  readonly days?: number | null | undefined;
  readonly note?: string | null | undefined;
  readonly reportId: string | number;
  readonly tenantId?: string | null | undefined;
};

export type ChatLiftLockInput = {
  readonly sanctionId: string | number;
  readonly tenantId?: string | null | undefined;
};

export type ChatMarkReadInput = {
  readonly conversationId: string | number;
  readonly messageId: string | number;
  readonly tenantId?: string | null | undefined;
};

export type ChatOpenDirectInput = {
  readonly tenantId?: string | null | undefined;
  readonly userId: string | number;
};

export type ChatReactInput = {
  readonly emoji?: string | null | undefined;
  readonly messageId: string | number;
  readonly tenantId?: string | null | undefined;
};

export type ChatReportInput = {
  readonly messageId: string | number;
  readonly reason: string;
  readonly tenantId?: string | null | undefined;
};

/** link: JSON object, e.g. a discussion card */
export type ChatSendInput = {
  readonly attachmentIds?: ReadonlyArray<string> | null | undefined;
  readonly body?: string | null | undefined;
  readonly conversationId: string | number;
  readonly idempotencyKey: string;
  readonly link?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type ChatSetPeerLockInput = {
  readonly locked: boolean;
  readonly scope: string;
  readonly scopeId?: string | number | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type ChatSetPresenceHiddenInput = {
  readonly hidden: boolean;
  readonly tenantId?: string | null | undefined;
};

export type ChatSetSupportMemberInput = {
  readonly listed: boolean;
  readonly tenantId?: string | null | undefined;
  readonly userId: string | number;
};

export type ChatUpdateBannedWordsInput = {
  readonly add?: ReadonlyArray<string> | null | undefined;
  readonly mode?: string | null | undefined;
  readonly remove?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type ChatUpdateGroupInput = {
  readonly addUserIds?: ReadonlyArray<string | number> | null | undefined;
  readonly conversationId: string | number;
  readonly removeUserIds?: ReadonlyArray<string | number> | null | undefined;
  readonly tenantId?: string | null | undefined;
  readonly title?: string | null | undefined;
};

export type ChatUpdateSupportInput = {
  readonly assigneeUserId?: string | number | null | undefined;
  readonly conversationId: string | number;
  readonly status?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type ClassLeaderboardInput = {
  readonly classId: string;
  readonly period?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type ControlRankSeriesInput = {
  readonly action: string;
  readonly classId: string;
  readonly expectedLosses: number;
  /** The series the screen shows: a mismatch (double click, stale screen) is refused with a conflict */
  readonly expectedWins: number;
  readonly reason: string;
  readonly studentId: string;
  readonly tenantId?: string | null | undefined;
};

export type CreateStudentDiscussionInput = {
  readonly assignmentId?: string | null | undefined;
  readonly attachmentIds?: ReadonlyArray<string> | null | undefined;
  readonly content: string;
  readonly idempotencyKey: string;
  /** People named with @ in the text; each gets a notice that opens the post */
  readonly mentionUserIds?: ReadonlyArray<string> | null | undefined;
  readonly subject?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
  readonly title: string;
};

export type CreateTeacherDiscussionInput = {
  readonly classId: string;
  readonly content: string;
  readonly idempotencyKey: string;
  readonly mentionUserIds?: ReadonlyArray<string> | null | undefined;
  readonly subject?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
  readonly title: string;
};

export type DeleteGradebookScoreInput = {
  readonly classId: string;
  readonly columnId: string;
  readonly studentId: string;
  readonly subjectId: string;
  readonly tenantId?: string | null | undefined;
};

export type DeleteStudentDiscussionItemInput = {
  readonly targetId: string;
  readonly targetType: string;
  readonly tenantId?: string | null | undefined;
};

export type EditTeachingScheduleSlotInput = {
  readonly assistantId?: string | number | null | undefined;
  readonly dryRun?: boolean | null | undefined;
  readonly eventId: string | number;
  readonly expectedVersion?: number | null | undefined;
  readonly newDate?: string | null | undefined;
  readonly periodNo?: number | null | undefined;
  readonly reason?: string | null | undefined;
  readonly removeAssistant?: boolean | null | undefined;
  readonly roomId?: string | number | null | undefined;
  readonly scope: TeachingScheduleChangeScopeInput;
  readonly subjectId?: string | number | null | undefined;
};

export type FollowStudentDiscussionInput = {
  readonly follow: boolean;
  readonly postId: string;
  readonly tenantId?: string | null | undefined;
};

export type GradebookWorkspaceInput = {
  readonly classId: string;
  readonly schoolId?: string | null | undefined;
  readonly subjectId: string;
  readonly tenantId?: string | null | undefined;
};

export type LessonLogStatus =
  | 'CONFIRMED'
  | 'PENDING';

export type LessonLogWeekAction =
  | 'APPROVED'
  | 'REOPENED'
  | 'REOPEN_DECLINED'
  | 'REOPEN_REQUESTED';

export type LessonLogWeekInput = {
  readonly schoolId: string | number;
  readonly teacherId: string | number;
  readonly weekStart: string;
};

export type LessonReportState =
  | 'LATE'
  | 'MISSING'
  | 'NONE'
  | 'ON_TIME';

export type MarkStudentAnnouncementReadInput = {
  readonly announcementId: string;
  readonly tenantId?: string | null | undefined;
};

export type RankEventInput = {
  readonly endsAt: string;
  readonly id?: string | number | null | undefined;
  /** Default XP; omitted on an edit keeps the stored kind */
  readonly kind?: RankEventKind | null | undefined;
  /** 1 to 3, default 1 */
  readonly multiplier?: number | null | undefined;
  readonly note?: string | null | undefined;
  /** A PET species key; required with EGG_SPECIES, refused with any other kind */
  readonly species?: string | null | undefined;
  readonly startsAt: string;
  readonly tenantId?: string | null | undefined;
  readonly title: string;
};

/** XP: rank XP gains. EGG_LEGEND: the S chance of a random egg (2% x multiplier, taken from C). EGG_SPEED: the warmth of each hand-in or self-study run. EGG_SPECIES: the weight of species among its rarity when an egg is bought or given. An EGG_* event never changes XP */
export type RankEventKind =
  | 'EGG_LEGEND'
  | 'EGG_SPECIES'
  | 'EGG_SPEED'
  | 'XP';

export type RankResetInput = {
  readonly announcement?: string | null | undefined;
  readonly name?: string | null | undefined;
  readonly startsOn: string;
  readonly tenantId?: string | null | undefined;
};

export type ReplyStudentDiscussionInput = {
  readonly attachmentIds?: ReadonlyArray<string> | null | undefined;
  readonly content: string;
  readonly idempotencyKey: string;
  readonly mentionUserIds?: ReadonlyArray<string> | null | undefined;
  readonly parentCommentId?: string | null | undefined;
  readonly postId: string;
  readonly tenantId?: string | null | undefined;
};

export type SaveSchoolPeriodTimesInput = {
  readonly effectiveFrom: string;
  readonly name: string;
  readonly schoolId: string | number;
  readonly slots: ReadonlyArray<TeachingPeriodSlotInput>;
};

export type SaveTeachingScheduleDraftInput = {
  readonly applyFrom: string;
  readonly batchId?: string | number | null | undefined;
  readonly expectedVersion?: number | null | undefined;
  /** Optional (max 100 chars). Only for a NEW batch (batchId null): a retry with the same key returns the batch the first save created. */
  readonly idempotencyKey?: string | null | undefined;
  readonly levelId?: string | number | null | undefined;
  readonly periodTemplateId: string | number;
  readonly repeatUntil: string;
  readonly rows: ReadonlyArray<TeachingScheduleDraftRowInput>;
  readonly schoolId: string | number;
  readonly subjectId?: string | number | null | undefined;
};

export type SendQuestionThreadMessageInput = {
  readonly attachmentIds?: ReadonlyArray<string> | null | undefined;
  readonly message: string;
  readonly tenantId?: string | null | undefined;
  readonly threadId: string;
};

export type SetClassLeaderboardEnabledInput = {
  readonly classId: string;
  readonly enabled: boolean;
  readonly tenantId?: string | null | undefined;
};

export type SetMyLeaderboardHiddenInput = {
  readonly hidden: boolean;
  readonly tenantId?: string | null | undefined;
};

export type SetStudentDiscussionHiddenInput = {
  readonly hidden: boolean;
  readonly targetId: string;
  readonly targetType: string;
  readonly tenantId?: string | null | undefined;
};

export type SetStudentDiscussionReactionInput = {
  readonly reaction: string;
  readonly targetId: string;
  readonly targetType: string;
  readonly tenantId?: string | null | undefined;
};

/** period: WEEK (default), MONTH, TERM (teachers/admins) or COURSE (the school year, 1 Sep - 31 Aug). scope: CLASS (default) or GRADE. */
export type StudentClassLeaderboardInput = {
  readonly classId?: string | null | undefined;
  readonly period?: string | null | undefined;
  readonly scope?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type StudentDashboardInput = {
  /** How many assignments to return, oldest due first: default 50, at most 500 */
  readonly assignmentLimit?: number | null | undefined;
  readonly classId?: string | null | undefined;
  readonly studentUserId?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

/** filter: ALL (default), UNANSWERED (no reply yet) or MINE. subject narrows by the subject chip. */
export type StudentDiscussionFeedInput = {
  readonly filter?: string | null | undefined;
  readonly page?: number | null | undefined;
  readonly size?: number | null | undefined;
  readonly subject?: string | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type StudentDiscussionModerationFeedInput = {
  readonly classId: string;
  readonly page?: number | null | undefined;
  readonly size?: number | null | undefined;
  readonly tenantId?: string | null | undefined;
};

export type StudentRankHistoryInput = {
  readonly classId: string;
  readonly studentId: string;
  readonly tenantId?: string | null | undefined;
};

export type SwapTeachingScheduleTeacherInput = {
  readonly dryRun?: boolean | null | undefined;
  readonly eventId: string | number;
  readonly expectedVersion?: number | null | undefined;
  readonly newTeacherId: string | number;
  readonly note?: string | null | undefined;
  readonly reason?: TeachingScheduleSwapReason | null | undefined;
  readonly scope: TeachingScheduleChangeScopeInput;
};

export type TeachingAccessState =
  | 'EXISTING'
  | 'NEW'
  | 'REVOKE';

export type TeachingHolidayKind =
  | 'COMPANY'
  | 'COMPENSATORY'
  | 'STATE';

export type TeachingPeriodSlotInput = {
  readonly endTime?: string | null | undefined;
  readonly periodNo: number;
  readonly session: TeachingSession;
  readonly startTime?: string | null | undefined;
};

export type TeachingScheduleChangeScopeInput = {
  readonly dates?: ReadonlyArray<string> | null | undefined;
  readonly kind: TeachingScheduleChangeScopeKind;
};

export type TeachingScheduleChangeScopeKind =
  | 'FROM_DATE_TO_END'
  | 'SELECTED_DATES'
  | 'THIS_ONLY';

export type TeachingScheduleConflictKind =
  | 'CLASS_TIME'
  | 'ROOM_TIME'
  | 'TEACHER_ON_LEAVE'
  | 'TEACHER_TIME'
  | 'TRAVEL_TIME';

export type TeachingScheduleDraftRowInput = {
  readonly assistantId?: string | number | null | undefined;
  readonly classId: string | number;
  readonly clientRowId: string;
  readonly eventId?: string | number | null | undefined;
  readonly newRoomName?: string | null | undefined;
  readonly note?: string | null | undefined;
  readonly periodNo: number;
  readonly roomId?: string | number | null | undefined;
  readonly teacherId?: string | number | null | undefined;
  readonly weekday: number;
};

export type TeachingScheduleFixKind =
  | 'CHANGE_PREVIOUS_TEACHER'
  | 'CHANGE_ROOM'
  | 'CHANGE_TEACHER';

export type TeachingScheduleReuseInput = {
  readonly keepRoomAndAssistant: boolean;
  readonly mode: string;
  readonly repeatUntil?: string | null | undefined;
  readonly skipHolidays: boolean;
  readonly sourceSchoolId: string | number;
  readonly sourceWeekStart: string;
  readonly weekStarts?: ReadonlyArray<string> | null | undefined;
};

export type TeachingScheduleRole =
  | 'ASSISTANT'
  | 'MAIN';

export type TeachingScheduleSeverity =
  | 'ERROR'
  | 'WARNING';

export type TeachingScheduleStatus =
  | 'CANCELLED'
  | 'DRAFT'
  | 'PUBLISHED';

export type TeachingScheduleSwapReason =
  | 'REASSIGNMENT'
  | 'TEACHER_ON_LEAVE'
  | 'TIME_CONFLICT';

export type TeachingSession =
  | 'AFTERNOON'
  | 'EVENING'
  | 'MORNING';

export type TeachingSlotOptionState =
  | 'BUSY'
  | 'FREE'
  | 'LEAVE'
  | 'SUGGESTED'
  | 'TRAVEL';

export type UpdateLessonLogEntryInput = {
  readonly actualPeriod: number;
  readonly comment?: string | null | undefined;
  readonly date: string;
  readonly eventId: string | number;
  readonly expectedVersion?: number | null | undefined;
  /** Further KCT periods taught in the same period; null keeps the saved ones, [] clears them */
  readonly extraPeriods?: ReadonlyArray<number> | null | undefined;
  readonly periodNo: number;
};

export type UpsertAttendanceInput = {
  readonly attendanceDate: string;
  readonly classId: string;
  readonly expectedVersion?: number | null | undefined;
  readonly idempotencyKey?: string | null | undefined;
  readonly lessonIndex: number;
  readonly operationId?: string | null | undefined;
  readonly schoolId?: string | null | undefined;
  readonly status: string;
  readonly studentId: string;
  readonly subjectId: string;
  readonly tenantId?: string | null | undefined;
};

export type UpsertGradebookScoreInput = {
  readonly classId: string;
  readonly columnId: string;
  readonly expectedVersion?: number | null | undefined;
  readonly idempotencyKey?: string | null | undefined;
  readonly kind: string;
  readonly label: string;
  readonly maxScore: number;
  readonly operationId?: string | null | undefined;
  readonly position?: number | null | undefined;
  readonly schoolId?: string | null | undefined;
  readonly score: number;
  readonly studentId: string;
  readonly subjectId: string;
  readonly tenantId?: string | null | undefined;
};

export type UpsertGradebookStudentNoteInput = {
  readonly bonusScore?: number | null | undefined;
  readonly classId: string;
  readonly classification?: string | null | undefined;
  readonly classificationComment?: string | null | undefined;
  readonly studentId: string;
  readonly subjectId: string;
  readonly tenantId?: string | null | undefined;
};

export type ClassLogPeriodFieldsFragment = { readonly eventId: string, readonly date: string, readonly periodNo: number, readonly classId: string, readonly className: string, readonly subjectName: string, readonly subjectId: string | null, readonly teacherName: string | null, readonly ppctPeriod: number, readonly actualPeriod: number, readonly lessonTitle: string | null, readonly comment: string | null, readonly status: LessonLogStatus, readonly late: boolean, readonly happened: boolean, readonly started: boolean, readonly version: number, readonly curriculumPeriodCount: number | null, readonly extraPeriods: ReadonlyArray<number>, readonly backfilled: boolean, readonly locked: boolean, readonly absentees: ReadonlyArray<{ readonly studentId: string, readonly shortName: string, readonly excused: boolean }>, readonly lateStudents: ReadonlyArray<{ readonly studentId: string, readonly shortName: string }> };

export type ClassLogWeekFieldsFragment = { readonly weekStart: string, readonly weekEnd: string, readonly weekNo: number, readonly days: ReadonlyArray<{ readonly date: string, readonly session: string | null, readonly holiday: string | null, readonly holidayAction: string | null, readonly periods: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly classId: string, readonly className: string, readonly subjectName: string, readonly subjectId: string | null, readonly teacherName: string | null, readonly ppctPeriod: number, readonly actualPeriod: number, readonly lessonTitle: string | null, readonly comment: string | null, readonly status: LessonLogStatus, readonly late: boolean, readonly happened: boolean, readonly started: boolean, readonly version: number, readonly curriculumPeriodCount: number | null, readonly extraPeriods: ReadonlyArray<number>, readonly backfilled: boolean, readonly locked: boolean, readonly absentees: ReadonlyArray<{ readonly studentId: string, readonly shortName: string, readonly excused: boolean }>, readonly lateStudents: ReadonlyArray<{ readonly studentId: string, readonly shortName: string }> }> }>, readonly stats: { readonly taught: number, readonly confirmed: number, readonly pending: number }, readonly lagChip: { readonly classId: string, readonly className: string, readonly lag: number } | null, readonly approvals: ReadonlyArray<{ readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> }> };

export type ClassLogApprovalFieldsFragment = { readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> };

export type ClassLogTeacherWeekQueryVariables = Exact<{
  weekStart: string;
  session?: string | null | undefined;
  status?: LessonLogStatus | null | undefined;
}>;


export type ClassLogTeacherWeekQuery = { readonly lms: { readonly lessonLogTeacherWeek: { readonly weekStart: string, readonly weekEnd: string, readonly weekNo: number, readonly days: ReadonlyArray<{ readonly date: string, readonly session: string | null, readonly holiday: string | null, readonly holidayAction: string | null, readonly periods: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly classId: string, readonly className: string, readonly subjectName: string, readonly subjectId: string | null, readonly teacherName: string | null, readonly ppctPeriod: number, readonly actualPeriod: number, readonly lessonTitle: string | null, readonly comment: string | null, readonly status: LessonLogStatus, readonly late: boolean, readonly happened: boolean, readonly started: boolean, readonly version: number, readonly curriculumPeriodCount: number | null, readonly extraPeriods: ReadonlyArray<number>, readonly backfilled: boolean, readonly locked: boolean, readonly absentees: ReadonlyArray<{ readonly studentId: string, readonly shortName: string, readonly excused: boolean }>, readonly lateStudents: ReadonlyArray<{ readonly studentId: string, readonly shortName: string }> }> }>, readonly stats: { readonly taught: number, readonly confirmed: number, readonly pending: number }, readonly lagChip: { readonly classId: string, readonly className: string, readonly lag: number } | null, readonly approvals: ReadonlyArray<{ readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> }> } } };

export type ClassLogClassWeekQueryVariables = Exact<{
  classId: string | number;
  weekStart: string;
}>;


export type ClassLogClassWeekQuery = { readonly lms: { readonly lessonLogClassWeek: { readonly weekStart: string, readonly weekEnd: string, readonly weekNo: number, readonly days: ReadonlyArray<{ readonly date: string, readonly session: string | null, readonly holiday: string | null, readonly holidayAction: string | null, readonly periods: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly classId: string, readonly className: string, readonly subjectName: string, readonly subjectId: string | null, readonly teacherName: string | null, readonly ppctPeriod: number, readonly actualPeriod: number, readonly lessonTitle: string | null, readonly comment: string | null, readonly status: LessonLogStatus, readonly late: boolean, readonly happened: boolean, readonly started: boolean, readonly version: number, readonly curriculumPeriodCount: number | null, readonly extraPeriods: ReadonlyArray<number>, readonly backfilled: boolean, readonly locked: boolean, readonly absentees: ReadonlyArray<{ readonly studentId: string, readonly shortName: string, readonly excused: boolean }>, readonly lateStudents: ReadonlyArray<{ readonly studentId: string, readonly shortName: string }> }> }>, readonly stats: { readonly taught: number, readonly confirmed: number, readonly pending: number }, readonly lagChip: { readonly classId: string, readonly className: string, readonly lag: number } | null, readonly approvals: ReadonlyArray<{ readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> }> } } };

export type ClassLogChangesQueryVariables = Exact<{
  weekStart: string;
  classId?: string | number | null | undefined;
}>;


export type ClassLogChangesQuery = { readonly lms: { readonly lessonLogChanges: ReadonlyArray<{ readonly id: string, readonly at: string, readonly actorId: string, readonly actorName: string | null, readonly classId: string, readonly className: string, readonly date: string, readonly periodNo: number, readonly field: string, readonly oldValue: string | null, readonly newValue: string | null }> } };

export type ClassLogCurriculumQueryVariables = Exact<{
  classId: string | number;
  subjectId: string | number;
}>;


export type ClassLogCurriculumQuery = { readonly lms: { readonly lessonLogCurriculum: ReadonlyArray<{ readonly topic: string | null, readonly period: number, readonly title: string }> } };

export type ClassLogSchoolWeekNoQueryVariables = Exact<{
  weekStart: string;
  schoolId?: string | number | null | undefined;
}>;


export type ClassLogSchoolWeekNoQuery = { readonly lms: { readonly schoolWeekNo: number } };

export type ClassLogUpdateEntryMutationVariables = Exact<{
  input: UpdateLessonLogEntryInput;
}>;


export type ClassLogUpdateEntryMutation = { readonly updateLessonLogEntry: { readonly eventId: string, readonly date: string, readonly periodNo: number, readonly classId: string, readonly className: string, readonly subjectName: string, readonly subjectId: string | null, readonly teacherName: string | null, readonly ppctPeriod: number, readonly actualPeriod: number, readonly lessonTitle: string | null, readonly comment: string | null, readonly status: LessonLogStatus, readonly late: boolean, readonly happened: boolean, readonly started: boolean, readonly version: number, readonly curriculumPeriodCount: number | null, readonly extraPeriods: ReadonlyArray<number>, readonly backfilled: boolean, readonly locked: boolean, readonly absentees: ReadonlyArray<{ readonly studentId: string, readonly shortName: string, readonly excused: boolean }>, readonly lateStudents: ReadonlyArray<{ readonly studentId: string, readonly shortName: string }> } };

export type ClassLogConfirmWeekMutationVariables = Exact<{
  weekStart: string;
}>;


export type ClassLogConfirmWeekMutation = { readonly confirmLessonLogWeek: { readonly taught: number, readonly confirmed: number, readonly pending: number, readonly skippedClosed: number } };

export type ClassLogClassYearQueryVariables = Exact<{
  classId: string | number;
  date: string;
  subjectId?: string | number | null | undefined;
}>;


export type ClassLogClassYearQuery = { readonly lms: { readonly lessonLogClassYear: { readonly from: string, readonly to: string, readonly periods: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly classId: string, readonly className: string, readonly subjectName: string, readonly subjectId: string | null, readonly teacherName: string | null, readonly ppctPeriod: number, readonly actualPeriod: number, readonly lessonTitle: string | null, readonly comment: string | null, readonly status: LessonLogStatus, readonly late: boolean, readonly happened: boolean, readonly started: boolean, readonly version: number, readonly curriculumPeriodCount: number | null, readonly extraPeriods: ReadonlyArray<number>, readonly backfilled: boolean, readonly locked: boolean, readonly absentees: ReadonlyArray<{ readonly studentId: string, readonly shortName: string, readonly excused: boolean }>, readonly lateStudents: ReadonlyArray<{ readonly studentId: string, readonly shortName: string }> }> } } };

export type ClassLogRequestReopenMutationVariables = Exact<{
  weekStart: string;
  schoolId: string | number;
  reason: string;
}>;


export type ClassLogRequestReopenMutation = { readonly requestLessonLogReopen: { readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> } };

export type ClassLogReviewQueryVariables = Exact<{
  weekStart: string;
  schoolId?: string | number | null | undefined;
  teacherId?: string | number | null | undefined;
}>;


export type ClassLogReviewQuery = { readonly lms: { readonly lessonLogReview: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly upcoming: number, readonly stats: { readonly taught: number, readonly confirmed: number, readonly pending: number }, readonly periods: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly classId: string, readonly className: string, readonly subjectName: string, readonly subjectId: string | null, readonly teacherName: string | null, readonly ppctPeriod: number, readonly actualPeriod: number, readonly lessonTitle: string | null, readonly comment: string | null, readonly status: LessonLogStatus, readonly late: boolean, readonly happened: boolean, readonly started: boolean, readonly version: number, readonly curriculumPeriodCount: number | null, readonly extraPeriods: ReadonlyArray<number>, readonly backfilled: boolean, readonly locked: boolean, readonly absentees: ReadonlyArray<{ readonly studentId: string, readonly shortName: string, readonly excused: boolean }>, readonly lateStudents: ReadonlyArray<{ readonly studentId: string, readonly shortName: string }> }>, readonly approval: { readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> } }> } };

export type ClassLogReviewChangesQueryVariables = Exact<{
  weekStart: string;
  schoolId: string | number;
  teacherId: string | number;
}>;


export type ClassLogReviewChangesQuery = { readonly lms: { readonly lessonLogReviewChanges: ReadonlyArray<{ readonly id: string, readonly at: string, readonly actorId: string, readonly actorName: string | null, readonly classId: string, readonly className: string, readonly date: string, readonly periodNo: number, readonly field: string, readonly oldValue: string | null, readonly newValue: string | null }> } };

export type ClassLogReopenRequestsQueryVariables = Exact<{ [key: string]: never; }>;


export type ClassLogReopenRequestsQuery = { readonly lms: { readonly lessonLogReopenRequests: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly schoolId: string, readonly schoolName: string, readonly weekStart: string, readonly reason: string | null, readonly at: string }> } };

export type ClassLogApproveWeekMutationVariables = Exact<{
  input: LessonLogWeekInput;
}>;


export type ClassLogApproveWeekMutation = { readonly approveLessonLogWeek: { readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> } };

export type ClassLogReopenWeekMutationVariables = Exact<{
  input: LessonLogWeekInput;
  note?: string | null | undefined;
}>;


export type ClassLogReopenWeekMutation = { readonly reopenLessonLogWeek: { readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> } };

export type ClassLogDeclineReopenMutationVariables = Exact<{
  input: LessonLogWeekInput;
  note?: string | null | undefined;
}>;


export type ClassLogDeclineReopenMutation = { readonly declineLessonLogReopen: { readonly schoolId: string, readonly schoolName: string, readonly locked: boolean, readonly reopenRequested: boolean, readonly events: ReadonlyArray<{ readonly id: string, readonly action: LessonLogWeekAction, readonly actorName: string | null, readonly note: string | null, readonly at: string }> } };

export type ClassLogLessonReportMatrixQueryVariables = Exact<{
  weekStart: string;
  schoolId?: string | number | null | undefined;
  subjectId?: string | number | null | undefined;
}>;


export type ClassLogLessonReportMatrixQuery = { readonly lms: { readonly lessonReportMatrix: { readonly weekStart: string, readonly days: ReadonlyArray<string>, readonly stats: { readonly periods: number, readonly teachers: number, readonly schools: number, readonly onTime: number, readonly late: number, readonly missing: number }, readonly rows: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly schoolId: string, readonly schoolName: string, readonly approved: boolean, readonly cells: ReadonlyArray<{ readonly date: string, readonly state: LessonReportState, readonly periods: number }> }>, readonly teachers: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string }> } } };

export type ClassLogRemindLessonReportMutationVariables = Exact<{
  teacherIds: ReadonlyArray<string | number> | string | number;
}>;


export type ClassLogRemindLessonReportMutation = { readonly remindLessonReport: number };

export type ElearningChatMessageFieldsFragment = { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> };

export type ElearningChatConversationFieldsFragment = { readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null };

export type ElearningChatReportPersonFieldsFragment = { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null };

export type ElearningChatReportFieldsFragment = { readonly id: string, readonly reason: string, readonly reporterId: string, readonly createdAt: string, readonly resolvedBy: string | null, readonly resolvedAt: string | null, readonly conversationId: string, readonly offenceNo: number | null, readonly message: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> }, readonly sender: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } | null, readonly reporter: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } | null };

export type ElearningChatSanctionFieldsFragment = { readonly id: string, readonly kind: string, readonly days: number | null, readonly reason: string, readonly note: string, readonly offenceNo: number | null, readonly createdAt: string, readonly createdByName: string, readonly lockedUntil: string | null, readonly active: boolean, readonly liftedAt: string | null, readonly liftedByName: string | null, readonly canLift: boolean, readonly person: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } };

export type ElearningChatConversationsQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  kind?: string | null | undefined;
  cursor?: string | null | undefined;
}>;


export type ElearningChatConversationsQuery = { readonly elearning: { readonly chatConversations: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null }> } };

export type ElearningChatMessagesQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  conversationId: string | number;
  before?: string | number | null | undefined;
  limit?: number | null | undefined;
}>;


export type ElearningChatMessagesQuery = { readonly elearning: { readonly chatMessages: ReadonlyArray<{ readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> }> } };

export type ElearningChatContactsQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningChatContactsQuery = { readonly elearning: { readonly chatContacts: ReadonlyArray<{ readonly userId: string, readonly displayName: string | null, readonly role: string, readonly academicClassId: string | null, readonly classLabel: string | null }> } };

export type ElearningChatUnreadCountQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningChatUnreadCountQuery = { readonly elearning: { readonly chatUnreadCount: number } };

export type ElearningChatSupportQueueQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  status?: string | null | undefined;
  assigneeUserId?: string | number | null | undefined;
  cursor?: string | null | undefined;
}>;


export type ElearningChatSupportQueueQuery = { readonly elearning: { readonly chatSupportQueue: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null }> } };

export type ElearningChatReportsQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  unresolvedOnly?: boolean | null | undefined;
}>;


export type ElearningChatReportsQuery = { readonly elearning: { readonly chatReports: ReadonlyArray<{ readonly id: string, readonly reason: string, readonly reporterId: string, readonly createdAt: string, readonly resolvedBy: string | null, readonly resolvedAt: string | null, readonly conversationId: string, readonly offenceNo: number | null, readonly message: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> }, readonly sender: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } | null, readonly reporter: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } | null }> } };

export type ElearningChatReportDetailQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  reportId: string | number;
}>;


export type ElearningChatReportDetailQuery = { readonly elearning: { readonly chatReport: { readonly reportCount: number, readonly homeroomName: string | null, readonly actions: ReadonlyArray<string>, readonly suggested: string, readonly suggestedDays: number | null, readonly report: { readonly id: string, readonly reason: string, readonly reporterId: string, readonly createdAt: string, readonly resolvedBy: string | null, readonly resolvedAt: string | null, readonly conversationId: string, readonly offenceNo: number | null, readonly message: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> }, readonly sender: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } | null, readonly reporter: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } | null }, readonly context: ReadonlyArray<{ readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> }>, readonly people: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly history: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly days: number | null, readonly reason: string, readonly note: string, readonly offenceNo: number | null, readonly createdAt: string, readonly createdByName: string, readonly lockedUntil: string | null, readonly active: boolean, readonly liftedAt: string | null, readonly liftedByName: string | null, readonly canLift: boolean, readonly person: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } }> } } };

export type ElearningChatSupportContextQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  conversationId: string | number;
}>;


export type ElearningChatSupportContextQuery = { readonly elearning: { readonly chatSupportContext: string | null } };

export type ElearningChatSupportStaffQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningChatSupportStaffQuery = { readonly elearning: { readonly chatSupportStaff: ReadonlyArray<{ readonly userId: string, readonly displayName: string }> } };

export type ElearningChatSupportMembersQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningChatSupportMembersQuery = { readonly elearning: { readonly chatSupportMembers: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly listed: boolean }> } };

export type ElearningChatMyPresenceHiddenQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningChatMyPresenceHiddenQuery = { readonly elearning: { readonly chatMyPresenceHidden: boolean } };

export type ElearningChatPeerLocksQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  admin?: boolean | null | undefined;
  schoolId?: string | number | null | undefined;
}>;


export type ElearningChatPeerLocksQuery = { readonly elearning: { readonly chatPeerLocks: ReadonlyArray<{ readonly scope: string, readonly scopeId: string, readonly name: string, readonly schoolId: string | null, readonly schoolName: string | null, readonly locked: boolean, readonly lockedByName: string | null, readonly lockedAt: string | null, readonly lockedAbove: string | null, readonly classCount: number | null, readonly lockedClassCount: number | null }> } };

export type ElearningChatSanctionsQueryVariables = Exact<{
  tenantId?: string | null | undefined;
  activeOnly?: boolean | null | undefined;
}>;


export type ElearningChatSanctionsQuery = { readonly elearning: { readonly chatSanctions: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly days: number | null, readonly reason: string, readonly note: string, readonly offenceNo: number | null, readonly createdAt: string, readonly createdByName: string, readonly lockedUntil: string | null, readonly active: boolean, readonly liftedAt: string | null, readonly liftedByName: string | null, readonly canLift: boolean, readonly person: { readonly userId: string, readonly displayName: string, readonly classLabel: string | null, readonly schoolName: string | null } }> } };

export type ElearningChatBannedWordsQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningChatBannedWordsQuery = { readonly elearning: { readonly chatBannedWords: { readonly words: ReadonlyArray<string>, readonly mode: string } } };

export type ElearningChatHandleReportMutationVariables = Exact<{
  input: ChatHandleReportInput;
}>;


export type ElearningChatHandleReportMutation = { readonly chatHandleReport: boolean };

export type ElearningChatLiftLockMutationVariables = Exact<{
  input: ChatLiftLockInput;
}>;


export type ElearningChatLiftLockMutation = { readonly chatLiftLock: boolean };

export type ElearningChatUpdateBannedWordsMutationVariables = Exact<{
  input: ChatUpdateBannedWordsInput;
}>;


export type ElearningChatUpdateBannedWordsMutation = { readonly chatUpdateBannedWords: { readonly words: ReadonlyArray<string>, readonly mode: string } };

export type ElearningChatSetPeerLockMutationVariables = Exact<{
  input: ChatSetPeerLockInput;
}>;


export type ElearningChatSetPeerLockMutation = { readonly chatSetPeerLock: boolean };

export type ElearningChatSetSupportMemberMutationVariables = Exact<{
  input: ChatSetSupportMemberInput;
}>;


export type ElearningChatSetSupportMemberMutation = { readonly chatSetSupportMember: boolean };

export type ElearningChatOpenDirectMutationVariables = Exact<{
  input: ChatOpenDirectInput;
}>;


export type ElearningChatOpenDirectMutation = { readonly chatOpenDirect: { readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null } };

export type ElearningChatCreateSupportMutationVariables = Exact<{
  input: ChatCreateSupportInput;
}>;


export type ElearningChatCreateSupportMutation = { readonly chatCreateSupport: { readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null } };

export type ElearningChatSendMutationVariables = Exact<{
  input: ChatSendInput;
}>;


export type ElearningChatSendMutation = { readonly chatSend: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } };

export type ElearningChatMarkReadMutationVariables = Exact<{
  input: ChatMarkReadInput;
}>;


export type ElearningChatMarkReadMutation = { readonly chatMarkRead: boolean };

export type ElearningChatReactMutationVariables = Exact<{
  input: ChatReactInput;
}>;


export type ElearningChatReactMutation = { readonly chatReact: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } };

export type ElearningChatCreateGroupMutationVariables = Exact<{
  input: ChatCreateGroupInput;
}>;


export type ElearningChatCreateGroupMutation = { readonly chatCreateGroup: { readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null } };

export type ElearningChatUpdateGroupMutationVariables = Exact<{
  input: ChatUpdateGroupInput;
}>;


export type ElearningChatUpdateGroupMutation = { readonly chatUpdateGroup: { readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null } | null };

export type ElearningChatReportMessageMutationVariables = Exact<{
  input: ChatReportInput;
}>;


export type ElearningChatReportMessageMutation = { readonly chatReport: boolean };

export type ElearningChatUpdateSupportMutationVariables = Exact<{
  input: ChatUpdateSupportInput;
}>;


export type ElearningChatUpdateSupportMutation = { readonly chatUpdateSupport: { readonly id: string, readonly kind: string, readonly title: string, readonly unreadCount: number, readonly supportStatus: string | null, readonly assigneeUserId: string | null, readonly readOnly: boolean, readonly lastMessageAt: string, readonly ownerUserId: string | null, readonly peerLocked: boolean, readonly participants: ReadonlyArray<{ readonly userId: string, readonly displayName: string, readonly role: string, readonly lastReadMessageId: string | null, readonly classLabel: string | null, readonly schoolName: string | null }>, readonly lastMessage: { readonly id: string, readonly conversationId: string, readonly senderId: string, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly link: string | null, readonly createdAt: string, readonly myReaction: string | null, readonly hidden: boolean, readonly attachments: ReadonlyArray<{ readonly id: string, readonly url: string | null, readonly width: number | null, readonly height: number | null }>, readonly reactions: ReadonlyArray<{ readonly emoji: string, readonly count: number }> } | null, readonly memberLock: { readonly until: string | null, readonly note: string } | null } };

export type ElearningChatSetPresenceHiddenMutationVariables = Exact<{
  input: ChatSetPresenceHiddenInput;
}>;


export type ElearningChatSetPresenceHiddenMutation = { readonly chatSetPresenceHidden: boolean };

export type ElearningStudentClassLeaderboardQueryVariables = Exact<{
  input?: StudentClassLeaderboardInput | null | undefined;
}>;


export type ElearningStudentClassLeaderboardQuery = { readonly elearning: { readonly studentClassLeaderboard: { readonly classId: string, readonly className: string | null, readonly enabled: boolean, readonly period: string, readonly scope: string, readonly periodEndsAt: string, readonly viewerHidden: boolean, readonly me: { readonly rank: number | null, readonly size: number, readonly xp: number, readonly gradeRank: number | null, readonly gradeSize: number, readonly xpToNextRank: number | null, readonly nextRankName: string | null } | null, readonly entries: ReadonlyArray<{ readonly rank: number | null, readonly studentId: string, readonly studentName: string | null, readonly xp: number, readonly streakDays: number, readonly rankChange: number | null, readonly isViewer: boolean, readonly rankDelta: number | null, readonly submittedInPeriod: number, readonly xpToday: number, readonly tierKey: string | null, readonly division: number | null, readonly frameKey: string | null, readonly hidden: boolean, readonly challenger: boolean, readonly grandmaster: boolean, readonly lp: number | null, readonly standing: number }> } } };

export type ElearningLeaderboardClassesQueryVariables = Exact<{ [key: string]: never; }>;


export type ElearningLeaderboardClassesQuery = { readonly elearning: { readonly leaderboardClasses: ReadonlyArray<{ readonly id: string, readonly name: string | null, readonly leaderboardEnabled: boolean, readonly grade: string | null, readonly academicYear: string | null, readonly schoolName: string | null }> } };

export type ElearningClassLeaderboardQueryVariables = Exact<{
  input: ClassLeaderboardInput;
}>;


export type ElearningClassLeaderboardQuery = { readonly elearning: { readonly classLeaderboard: { readonly classId: string, readonly className: string | null, readonly enabled: boolean, readonly period: string, readonly scope: string, readonly periodEndsAt: string, readonly viewerHidden: boolean, readonly entries: ReadonlyArray<{ readonly rank: number | null, readonly studentId: string, readonly studentName: string | null, readonly xp: number, readonly streakDays: number, readonly rankChange: number | null, readonly isViewer: boolean, readonly submittedInPeriod: number, readonly tierKey: string | null, readonly division: number | null, readonly frameKey: string | null, readonly hidden: boolean, readonly challenger: boolean, readonly grandmaster: boolean, readonly lp: number | null, readonly standing: number }> } } };

export type ElearningClassRanksQueryVariables = Exact<{
  input: ClassLeaderboardInput;
}>;


export type ElearningClassRanksQuery = { readonly elearning: { readonly classRanks: ReadonlyArray<{ readonly studentId: string, readonly name: string | null, readonly tierKey: string | null, readonly division: number | null, readonly lp: number, readonly challenger: boolean, readonly grandmaster: boolean, readonly gradeRank: number | null, readonly gradeSize: number, readonly inSeries: boolean, readonly seriesWins: number, readonly seriesLosses: number, readonly seriesGames: number, readonly weekXp: number, readonly weekReasons: ReadonlyArray<{ readonly reason: string, readonly count: number, readonly delta: number }>, readonly weekMove: { readonly id: string, readonly kind: string, readonly fromKey: string | null, readonly fromDivision: number | null, readonly toKey: string, readonly toDivision: number | null, readonly at: string } | null }> } };

export type ElearningStudentRankHistoryQueryVariables = Exact<{
  input: StudentRankHistoryInput;
}>;


export type ElearningStudentRankHistoryQuery = { readonly elearning: { readonly studentRankHistory: { readonly studentId: string, readonly name: string | null, readonly tierKey: string | null, readonly division: number | null, readonly lp: number, readonly placementRemaining: number, readonly placementWins: number, readonly season: { readonly key: string, readonly label: string, readonly startsOn: string, readonly endsOn: string }, readonly changes: ReadonlyArray<{ readonly id: string, readonly delta: number, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly at: string, readonly lpAfter: number, readonly tierKey: string | null, readonly division: number | null, readonly kind: string, readonly run: number | null, readonly correctCount: number | null, readonly questionCount: number | null, readonly retryPct: number | null, readonly tierPct: number | null, readonly note: string | null, readonly actorName: string | null, readonly reasons: ReadonlyArray<{ readonly reason: string, readonly delta: number }> }>, readonly moves: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly fromKey: string | null, readonly fromDivision: number | null, readonly toKey: string, readonly toDivision: number | null, readonly at: string }> } } };

export type ElearningPetRosterQueryVariables = Exact<{
  classId?: string | null | undefined;
}>;


export type ElearningPetRosterQuery = { readonly elearning: { readonly petRoster: ReadonlyArray<{ readonly studentId: string, readonly name: string | null, readonly classId: string, readonly companion: string | null, readonly resting: string | null, readonly lastWarmAt: string | null, readonly species: ReadonlyArray<{ readonly species: string, readonly firstAt: string }>, readonly eggs: ReadonlyArray<{ readonly rarity: string | null, readonly warmth: number, readonly need: number, readonly incubating: boolean }> }> } };

export type ElearningRankSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type ElearningRankSettingsQuery = { readonly elearning: { readonly rankSettings: { readonly rankPaused: boolean, readonly petPaused: boolean, readonly resets: ReadonlyArray<{ readonly startsOn: string, readonly name: string | null, readonly announcement: string | null }>, readonly events: ReadonlyArray<{ readonly id: string, readonly title: string, readonly note: string | null, readonly startsAt: string, readonly endsAt: string, readonly multiplier: number, readonly kind: RankEventKind, readonly species: string | null }> } } };

export type ElearningSaveRankResetMutationVariables = Exact<{
  input: RankResetInput;
}>;


export type ElearningSaveRankResetMutation = { readonly saveRankReset: { readonly startsOn: string, readonly name: string | null, readonly announcement: string | null } };

export type ElearningDeleteRankResetMutationVariables = Exact<{
  startsOn: string;
}>;


export type ElearningDeleteRankResetMutation = { readonly deleteRankReset: boolean };

export type ElearningSaveRankEventMutationVariables = Exact<{
  input: RankEventInput;
}>;


export type ElearningSaveRankEventMutation = { readonly saveRankEvent: { readonly id: string, readonly title: string, readonly note: string | null, readonly startsAt: string, readonly endsAt: string, readonly multiplier: number, readonly kind: RankEventKind, readonly species: string | null } };

export type ElearningDeleteRankEventMutationVariables = Exact<{
  id: string | number;
}>;


export type ElearningDeleteRankEventMutation = { readonly deleteRankEvent: boolean };

export type ElearningSetRankPauseMutationVariables = Exact<{
  scope: string;
  paused: boolean;
}>;


export type ElearningSetRankPauseMutation = { readonly setRankPause: { readonly rankPaused: boolean, readonly petPaused: boolean } };

export type ElearningControlRankSeriesMutationVariables = Exact<{
  input: ControlRankSeriesInput;
}>;


export type ElearningControlRankSeriesMutation = { readonly controlRankSeries: { readonly studentId: string, readonly action: string, readonly inSeries: boolean, readonly seriesWins: number, readonly seriesLosses: number, readonly promoted: boolean } };

export type ElearningSetClassLeaderboardEnabledMutationVariables = Exact<{
  input: SetClassLeaderboardEnabledInput;
}>;


export type ElearningSetClassLeaderboardEnabledMutation = { readonly setClassLeaderboardEnabled: { readonly id: string, readonly name: string | null, readonly leaderboardEnabled: boolean } };

export type ElearningSetMyLeaderboardHiddenMutationVariables = Exact<{
  input: SetMyLeaderboardHiddenInput;
}>;


export type ElearningSetMyLeaderboardHiddenMutation = { readonly setMyLeaderboardHidden: boolean };

export type ElearningDiscussionModerationClassesQueryVariables = Exact<{ [key: string]: never; }>;


export type ElearningDiscussionModerationClassesQuery = { readonly elearning: { readonly discussionModerationClasses: ReadonlyArray<{ readonly id: string, readonly name: string | null, readonly schoolName: string | null, readonly postCount: number, readonly hiddenCount: number }> } };

export type ElearningDiscussionModerationFeedQueryVariables = Exact<{
  input: StudentDiscussionModerationFeedInput;
}>;


export type ElearningDiscussionModerationFeedQuery = { readonly elearning: { readonly discussionModerationFeed: { readonly page: number, readonly size: number, readonly totalItems: number, readonly hasNext: boolean, readonly items: ReadonlyArray<{ readonly id: string, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly title: string | null, readonly content: string | null, readonly createdAt: string | null, readonly hidden: boolean, readonly commentCount: number, readonly latestActivityAt: string | null, readonly hasMoreComments: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly comments: ReadonlyArray<{ readonly id: string, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly hidden: boolean, readonly deleted: boolean, readonly replyCount: number, readonly hasMoreReplies: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly replies: ReadonlyArray<{ readonly id: string, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly hidden: boolean, readonly deleted: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }> }> }> }> } } };

export type ElearningDiscussionModerationCommentsQueryVariables = Exact<{
  postId: string;
  parentId?: string | null | undefined;
  page?: number | null | undefined;
  size?: number | null | undefined;
}>;


export type ElearningDiscussionModerationCommentsQuery = { readonly elearning: { readonly discussionModerationComments: { readonly hasNext: boolean, readonly items: ReadonlyArray<{ readonly id: string, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly hidden: boolean, readonly deleted: boolean, readonly replyCount: number, readonly hasMoreReplies: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly replies: ReadonlyArray<{ readonly id: string, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly hidden: boolean, readonly deleted: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }> }> }> } } };

export type ElearningSetStudentDiscussionHiddenMutationVariables = Exact<{
  input: SetStudentDiscussionHiddenInput;
}>;


export type ElearningSetStudentDiscussionHiddenMutation = { readonly setStudentDiscussionHidden: { readonly targetType: string, readonly targetId: string, readonly hidden: boolean, readonly deleted: boolean } };

export type ElearningReplyStudentDiscussionAsTeacherMutationVariables = Exact<{
  input: ReplyStudentDiscussionInput;
}>;


export type ElearningReplyStudentDiscussionAsTeacherMutation = { readonly replyStudentDiscussionAsTeacher: { readonly id: string } };

export type ElearningCreateStudentDiscussionAsTeacherMutationVariables = Exact<{
  input: CreateTeacherDiscussionInput;
}>;


export type ElearningCreateStudentDiscussionAsTeacherMutation = { readonly createStudentDiscussionAsTeacher: { readonly id: string } };

export type ElearningDeleteStudentDiscussionItemMutationVariables = Exact<{
  input: DeleteStudentDiscussionItemInput;
}>;


export type ElearningDeleteStudentDiscussionItemMutation = { readonly deleteStudentDiscussionItem: { readonly targetType: string, readonly targetId: string, readonly hidden: boolean, readonly deleted: boolean } };

export type ElearningSetStudentDiscussionReactionAsTeacherMutationVariables = Exact<{
  input: SetStudentDiscussionReactionInput;
}>;


export type ElearningSetStudentDiscussionReactionAsTeacherMutation = { readonly setStudentDiscussionReactionAsTeacher: { readonly targetType: string, readonly targetId: string, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }> } };

export type ElearningTeacherQuestionThreadsQueryVariables = Exact<{ [key: string]: never; }>;


export type ElearningTeacherQuestionThreadsQuery = { readonly elearning: { readonly teacherQuestionThreads: ReadonlyArray<{ readonly id: string, readonly assignmentTitle: string | null, readonly className: string | null, readonly questionIndex: number, readonly studentName: string | null, readonly status: string, readonly lastMessageAt: string | null, readonly lastMessagePreview: string | null }> } };

export type ElearningTeacherQuestionThreadQueryVariables = Exact<{
  id: string;
}>;


export type ElearningTeacherQuestionThreadQuery = { readonly elearning: { readonly teacherQuestionThread: { readonly id: string, readonly assignmentTitle: string | null, readonly className: string | null, readonly questionIndex: number, readonly questionPrompt: string | null, readonly studentName: string | null, readonly studentAnswerText: string | null, readonly correctAnswerText: string | null, readonly status: string, readonly messages: ReadonlyArray<{ readonly id: string, readonly senderName: string | null, readonly senderRole: string, readonly body: string, readonly createdAt: string }> } } };

export type ElearningAnswerQuestionThreadMutationVariables = Exact<{
  input: SendQuestionThreadMessageInput;
}>;


export type ElearningAnswerQuestionThreadMutation = { readonly answerQuestionThread: { readonly id: string } };

export type ElearningSelfPracticeTopicsQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningSelfPracticeTopicsQuery = { readonly elearning: { readonly selfPracticeTopics: ReadonlyArray<{ readonly subjectId: string, readonly subjectName: string | null, readonly levelId: string, readonly levelName: string | null, readonly topicId: string, readonly topicName: string | null, readonly questionCount: number, readonly partCount: number, readonly visible: boolean }> } };

export type ElearningSetSelfPracticeTopicsVisibleMutationVariables = Exact<{
  topicIds: ReadonlyArray<string> | string;
  visible: boolean;
  tenantId?: string | null | undefined;
}>;


export type ElearningSetSelfPracticeTopicsVisibleMutation = { readonly setSelfPracticeTopicsVisible: number };

export type ElearningStudentDashboardQueryVariables = Exact<{
  input?: StudentDashboardInput | null | undefined;
}>;


export type ElearningStudentDashboardQuery = { readonly elearning: { readonly studentDashboard: { readonly tenantId: string, readonly assignmentsHasMore: boolean | null, readonly viewer: { readonly userId: string, readonly tenantId: string, readonly accountType: string | null, readonly accessLevel: string | null }, readonly profile: { readonly userId: string, readonly studentId: string | null, readonly studentCode: string | null, readonly fullName: string | null, readonly email: string | null, readonly schoolId: string | null, readonly academicClassId: string | null, readonly status: string | null, readonly updatedAt: string | null, readonly leaderboardEnabled: boolean, readonly className: string | null, readonly schoolName: string | null }, readonly summary: { readonly enrolledCourseCount: number, readonly activeAssignmentCount: number, readonly pendingActionCount: number, readonly generatedAt: string, readonly scoreSummary: { readonly completedAttemptCount: number, readonly attemptedAssignmentCount: number, readonly passedAttemptCount: number, readonly averagePercent: number, readonly bestPercent: number } }, readonly courses: ReadonlyArray<{ readonly id: string, readonly title: string, readonly status: string | null, readonly progressPercent: number, readonly updatedAt: string | null }>, readonly assignments: ReadonlyArray<{ readonly id: string, readonly quizId: string | null, readonly title: string, readonly status: string | null, readonly dueAt: string | null, readonly scorePercent: number | null, readonly bestScorePercent: number | null, readonly resultsAvailableAt: string | null, readonly assignedAt: string | null, readonly startAt: string | null, readonly submittedAt: string | null, readonly subjectName: string | null, readonly teacherName: string | null, readonly questionCount: number | null, readonly estimatedMinutes: number | null, readonly kind: string, readonly answeredCount: number | null, readonly score: number | null, readonly maxScore: number | null, readonly totalQuestions: number | null, readonly correctCount: number | null, readonly attemptCount: number, readonly onTime: boolean | null, readonly minutesBeforeDue: number | null, readonly xpReward: number, readonly closed: boolean, readonly handedIn: boolean, readonly retakeGranted: boolean }>, readonly nextActions: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly label: string, readonly targetId: string | null, readonly dueAt: string | null }>, readonly announcements: ReadonlyArray<{ readonly id: string, readonly title: string, readonly content: string | null, readonly pinned: boolean, readonly publishedAt: string | null, readonly updatedAt: string | null }> } } };

export type ElearningStudentDiscussionFeedQueryVariables = Exact<{
  input?: StudentDiscussionFeedInput | null | undefined;
}>;


export type ElearningStudentDiscussionFeedQuery = { readonly elearning: { readonly discussionFeed: { readonly page: number, readonly size: number, readonly totalItems: number, readonly hasNext: boolean, readonly items: ReadonlyArray<{ readonly id: string, readonly authorId: string | null, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly academicClassId: string | null, readonly className: string | null, readonly title: string | null, readonly content: string | null, readonly createdAt: string | null, readonly attachmentIds: ReadonlyArray<string>, readonly assignmentId: string | null, readonly subject: string | null, readonly pinned: boolean, readonly acceptedReplyId: string | null, readonly following: boolean, readonly commentCount: number, readonly hasMoreComments: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly comments: ReadonlyArray<{ readonly id: string, readonly parentId: string | null, readonly authorId: string | null, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly attachmentIds: ReadonlyArray<string>, readonly deleted: boolean, readonly viewerReaction: string | null, readonly replyCount: number, readonly hasMoreReplies: boolean, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly replies: ReadonlyArray<{ readonly id: string, readonly parentId: string | null, readonly authorId: string | null, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly attachmentIds: ReadonlyArray<string>, readonly deleted: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }> }> }> }> } } };

export type ElearningStudentDiscussionCommentsQueryVariables = Exact<{
  postId: string;
  parentId?: string | null | undefined;
  page?: number | null | undefined;
  size?: number | null | undefined;
  tenantId?: string | null | undefined;
}>;


export type ElearningStudentDiscussionCommentsQuery = { readonly elearning: { readonly discussionComments: { readonly hasNext: boolean, readonly items: ReadonlyArray<{ readonly id: string, readonly parentId: string | null, readonly authorId: string | null, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly attachmentIds: ReadonlyArray<string>, readonly deleted: boolean, readonly viewerReaction: string | null, readonly replyCount: number, readonly hasMoreReplies: boolean, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly replies: ReadonlyArray<{ readonly id: string, readonly parentId: string | null, readonly authorId: string | null, readonly authorName: string | null, readonly authorInitials: string | null, readonly authorIsTeacher: boolean, readonly content: string | null, readonly createdAt: string | null, readonly attachmentIds: ReadonlyArray<string>, readonly deleted: boolean, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }> }> }> } } };

export type ElearningCreateStudentDiscussionMutationVariables = Exact<{
  input: CreateStudentDiscussionInput;
}>;


export type ElearningCreateStudentDiscussionMutation = { readonly createStudentDiscussion: { readonly id: string, readonly authorId: string | null, readonly authorName: string | null, readonly authorInitials: string | null, readonly academicClassId: string | null, readonly className: string | null, readonly title: string | null, readonly content: string | null, readonly createdAt: string | null, readonly attachmentIds: ReadonlyArray<string>, readonly assignmentId: string | null, readonly viewerReaction: string | null, readonly hidden: boolean, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly comments: ReadonlyArray<{ readonly id: string }> } };

export type ElearningFollowStudentDiscussionMutationVariables = Exact<{
  input: FollowStudentDiscussionInput;
}>;


export type ElearningFollowStudentDiscussionMutation = { readonly followStudentDiscussion: boolean };

export type ElearningReplyStudentDiscussionMutationVariables = Exact<{
  input: ReplyStudentDiscussionInput;
}>;


export type ElearningReplyStudentDiscussionMutation = { readonly replyStudentDiscussion: { readonly id: string, readonly parentId: string | null, readonly authorId: string | null, readonly authorName: string | null, readonly authorInitials: string | null, readonly content: string | null, readonly createdAt: string | null, readonly attachmentIds: ReadonlyArray<string>, readonly viewerReaction: string | null, readonly hidden: boolean, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }>, readonly replies: ReadonlyArray<{ readonly id: string }> } };

export type ElearningSetStudentDiscussionReactionMutationVariables = Exact<{
  input: SetStudentDiscussionReactionInput;
}>;


export type ElearningSetStudentDiscussionReactionMutation = { readonly setStudentDiscussionReaction: { readonly targetType: string, readonly targetId: string, readonly viewerReaction: string | null, readonly reactions: ReadonlyArray<{ readonly reaction: string, readonly count: number }> } };

export type ElearningMarkStudentAnnouncementReadMutationVariables = Exact<{
  input: MarkStudentAnnouncementReadInput;
}>;


export type ElearningMarkStudentAnnouncementReadMutation = { readonly markStudentAnnouncementRead: { readonly announcementId: string, readonly read: boolean, readonly readAt: string } };

export type ElearningMyQuestionThreadsQueryVariables = Exact<{
  status?: string | null | undefined;
  tenantId?: string | null | undefined;
}>;


export type ElearningMyQuestionThreadsQuery = { readonly elearning: { readonly myQuestionThreads: ReadonlyArray<{ readonly id: string, readonly assignmentId: string, readonly assignmentTitle: string | null, readonly subjectName: string | null, readonly className: string | null, readonly questionIndex: number, readonly questionPrompt: string | null, readonly studentAnswerText: string | null, readonly correctAnswerText: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly teacherGender: string | null, readonly status: string, readonly lastMessageAt: string | null, readonly lastMessagePreview: string | null, readonly unread: boolean }> } };

export type ElearningQuestionThreadQueryVariables = Exact<{
  id: string;
  tenantId?: string | null | undefined;
}>;


export type ElearningQuestionThreadQuery = { readonly elearning: { readonly questionThread: { readonly id: string, readonly assignmentId: string, readonly assignmentTitle: string | null, readonly subjectName: string | null, readonly className: string | null, readonly questionIndex: number, readonly questionPrompt: string | null, readonly studentAnswerText: string | null, readonly correctAnswerText: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly teacherGender: string | null, readonly status: string, readonly lastMessageAt: string | null, readonly lastMessagePreview: string | null, readonly unread: boolean, readonly messages: ReadonlyArray<{ readonly id: string, readonly senderId: string, readonly senderName: string | null, readonly senderRole: string, readonly mine: boolean, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly createdAt: string }> } } };

export type ElearningSendQuestionThreadMessageMutationVariables = Exact<{
  input: SendQuestionThreadMessageInput;
}>;


export type ElearningSendQuestionThreadMessageMutation = { readonly sendQuestionThreadMessage: { readonly id: string, readonly assignmentId: string, readonly assignmentTitle: string | null, readonly subjectName: string | null, readonly className: string | null, readonly questionIndex: number, readonly questionPrompt: string | null, readonly studentAnswerText: string | null, readonly correctAnswerText: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly teacherGender: string | null, readonly status: string, readonly lastMessageAt: string | null, readonly lastMessagePreview: string | null, readonly unread: boolean, readonly messages: ReadonlyArray<{ readonly id: string, readonly senderId: string, readonly senderName: string | null, readonly senderRole: string, readonly mine: boolean, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly createdAt: string }> } };

export type ElearningAskTeacherAboutQuestionMutationVariables = Exact<{
  input: AskTeacherAboutQuestionInput;
}>;


export type ElearningAskTeacherAboutQuestionMutation = { readonly askTeacherAboutQuestion: { readonly id: string, readonly assignmentId: string, readonly assignmentTitle: string | null, readonly subjectName: string | null, readonly className: string | null, readonly questionIndex: number, readonly questionPrompt: string | null, readonly studentAnswerText: string | null, readonly correctAnswerText: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly teacherGender: string | null, readonly status: string, readonly lastMessageAt: string | null, readonly lastMessagePreview: string | null, readonly unread: boolean, readonly messages: ReadonlyArray<{ readonly id: string, readonly senderId: string, readonly senderName: string | null, readonly senderRole: string, readonly mine: boolean, readonly body: string, readonly attachmentIds: ReadonlyArray<string>, readonly createdAt: string }> } };

export type ElearningMarkQuestionThreadReadMutationVariables = Exact<{
  threadId: string | number;
  tenantId?: string | null | undefined;
}>;


export type ElearningMarkQuestionThreadReadMutation = { readonly markStudentQuestionThreadRead: boolean };

export type ElearningMyThemeQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningMyThemeQuery = { readonly elearning: { readonly myTheme: string } };

export type ElearningSetMyThemeMutationVariables = Exact<{
  theme: string;
  tenantId?: string | null | undefined;
}>;


export type ElearningSetMyThemeMutation = { readonly setMyTheme: string };

export type StudentPetFieldsFragment = { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> };

export type PetEggFieldsFragment = { readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean };

export type ElearningMyPetQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningMyPetQuery = { readonly elearning: { readonly myPet: { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> } } };

export type ElearningChoosePetMutationVariables = Exact<{
  species?: string | null | undefined;
  name?: string | null | undefined;
  tenantId?: string | null | undefined;
}>;


export type ElearningChoosePetMutation = { readonly choosePet: { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> } };

export type ElearningFeedPetMutationVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningFeedPetMutation = { readonly feedPet: { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> } };

export type ElearningBuyPetEggMutationVariables = Exact<{
  offer: string;
  tenantId?: string | null | undefined;
}>;


export type ElearningBuyPetEggMutation = { readonly buyPetEgg: { readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean } };

export type ElearningIncubatePetEggMutationVariables = Exact<{
  eggId: string | number;
  tenantId?: string | null | undefined;
}>;


export type ElearningIncubatePetEggMutation = { readonly incubatePetEgg: { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> } };

export type ElearningOpenPetEggMutationVariables = Exact<{
  eggId: string | number;
  name?: string | null | undefined;
  tenantId?: string | null | undefined;
}>;


export type ElearningOpenPetEggMutation = { readonly openPetEgg: { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> } };

export type ElearningRaisePetMutationVariables = Exact<{
  petId: string | number;
  tenantId?: string | null | undefined;
}>;


export type ElearningRaisePetMutation = { readonly raisePet: { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> } };

export type ElearningShowPetMutationVariables = Exact<{
  petId?: string | number | null | undefined;
  shown: boolean;
  tenantId?: string | null | undefined;
}>;


export type ElearningShowPetMutation = { readonly showPet: { readonly warmth: number, readonly hatchWarmth: number, readonly firstPick: boolean, readonly paused: boolean, readonly hatched: boolean, readonly hatchedAt: string | null, readonly species: string | null, readonly name: string | null, readonly growth: number, readonly stage: number, readonly stageFrom: number, readonly nextStageAt: number | null, readonly bonusPct: number, readonly seeds: number, readonly fullness: number, readonly sad: boolean, readonly streak: number, readonly streakDays: ReadonlyArray<string>, readonly hungryDays: number, readonly eggElement: string | null, readonly eggRarity: string | null, readonly shown: boolean, readonly answerBank: number, readonly collected: ReadonlyArray<string>, readonly hatchStats: { readonly onTime: number, readonly averageScore: number | null, readonly early: number } | null, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly warmthDelta: number, readonly growthDelta: number, readonly seedsDelta: number, readonly bonusPct: number, readonly at: string, readonly streak: number | null }>, readonly leftPet: { readonly species: string | null, readonly name: string | null, readonly stage: number, readonly days: number, readonly at: string } | null, readonly eggs: ReadonlyArray<{ readonly id: string, readonly element: string, readonly rarity: string, readonly warmth: number, readonly need: number, readonly incubating: boolean, readonly climbs: boolean, readonly tet: boolean }>, readonly kept: ReadonlyArray<{ readonly id: string, readonly species: string, readonly name: string | null, readonly growth: number, readonly stage: number, readonly shown: boolean }> } };

export type StudentWalletFieldsFragment = { readonly coins: number, readonly gems: number, readonly earnedToday: number, readonly dailyCap: number, readonly owned: ReadonlyArray<string>, readonly worn: ReadonlyArray<string>, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentTitle: string | null, readonly item: string | null, readonly coinsDelta: number, readonly gemsDelta: number, readonly at: string, readonly zeroReason: string | null }> };

export type ElearningMyWalletQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningMyWalletQuery = { readonly elearning: { readonly myWallet: { readonly coins: number, readonly gems: number, readonly earnedToday: number, readonly dailyCap: number, readonly owned: ReadonlyArray<string>, readonly worn: ReadonlyArray<string>, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentTitle: string | null, readonly item: string | null, readonly coinsDelta: number, readonly gemsDelta: number, readonly at: string, readonly zeroReason: string | null }> } } };

export type ElearningMyWalletHistoryQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningMyWalletHistoryQuery = { readonly elearning: { readonly myWalletHistory: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentTitle: string | null, readonly item: string | null, readonly coinsDelta: number, readonly gemsDelta: number, readonly at: string, readonly zeroReason: string | null }> } };

export type ElearningBuyPetItemMutationVariables = Exact<{
  item: string;
  tenantId?: string | null | undefined;
}>;


export type ElearningBuyPetItemMutation = { readonly buyPetItem: { readonly coins: number, readonly gems: number, readonly earnedToday: number, readonly dailyCap: number, readonly owned: ReadonlyArray<string>, readonly worn: ReadonlyArray<string>, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentTitle: string | null, readonly item: string | null, readonly coinsDelta: number, readonly gemsDelta: number, readonly at: string, readonly zeroReason: string | null }> } };

export type ElearningWearPetItemsMutationVariables = Exact<{
  items: ReadonlyArray<string> | string;
  tenantId?: string | null | undefined;
}>;


export type ElearningWearPetItemsMutation = { readonly wearPetItems: { readonly coins: number, readonly gems: number, readonly earnedToday: number, readonly dailyCap: number, readonly owned: ReadonlyArray<string>, readonly worn: ReadonlyArray<string>, readonly recent: ReadonlyArray<{ readonly id: string, readonly kind: string, readonly assignmentTitle: string | null, readonly item: string | null, readonly coinsDelta: number, readonly gemsDelta: number, readonly at: string, readonly zeroReason: string | null }> } };

export type ElearningMyRankQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningMyRankQuery = { readonly elearning: { readonly myRank: { readonly tierKey: string | null, readonly division: number | null, readonly lp: number, readonly inSeries: boolean, readonly seriesWins: number, readonly seriesLosses: number, readonly seriesGamesLeft: number, readonly seriesGames: number, readonly challenger: boolean, readonly grandmaster: boolean, readonly gradeRank: number | null, readonly gradeSize: number, readonly shieldRemaining: number, readonly placementRemaining: number, readonly placementWins: number, readonly paused: boolean, readonly nextReset: { readonly startsOn: string, readonly name: string | null, readonly announcement: string | null } | null, readonly events: ReadonlyArray<{ readonly id: string, readonly title: string, readonly note: string | null, readonly startsAt: string, readonly endsAt: string, readonly multiplier: number, readonly kind: RankEventKind, readonly species: string | null }>, readonly season: { readonly key: string, readonly label: string, readonly startsOn: string, readonly endsOn: string }, readonly recentChanges: ReadonlyArray<{ readonly id: string, readonly delta: number, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly at: string, readonly lpAfter: number, readonly tierKey: string | null, readonly division: number | null, readonly kind: string, readonly run: number | null, readonly correctCount: number | null, readonly questionCount: number | null, readonly retryPct: number | null, readonly tierPct: number | null, readonly reasons: ReadonlyArray<{ readonly reason: string, readonly delta: number }> }>, readonly pendingMove: { readonly id: string, readonly kind: string, readonly fromKey: string | null, readonly fromDivision: number | null, readonly toKey: string, readonly toDivision: number | null, readonly at: string } | null } } };

export type ElearningMyRankHistoryQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningMyRankHistoryQuery = { readonly elearning: { readonly myRankHistory: { readonly changes: ReadonlyArray<{ readonly id: string, readonly delta: number, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly at: string, readonly lpAfter: number, readonly tierKey: string | null, readonly division: number | null, readonly kind: string, readonly run: number | null, readonly correctCount: number | null, readonly questionCount: number | null, readonly retryPct: number | null, readonly tierPct: number | null, readonly reasons: ReadonlyArray<{ readonly reason: string, readonly delta: number }> }> } } };

export type ElearningGradeRankBoardQueryVariables = Exact<{
  limit?: number | null | undefined;
  scope?: string | null | undefined;
  tenantId?: string | null | undefined;
}>;


export type ElearningGradeRankBoardQuery = { readonly elearning: { readonly gradeRankBoard: ReadonlyArray<{ readonly rank: number, readonly studentId: string, readonly name: string, readonly tierKey: string, readonly division: number | null, readonly lp: number, readonly challenger: boolean, readonly grandmaster: boolean, readonly isViewer: boolean, readonly frameKey: string | null, readonly schoolName: string | null, readonly className: string | null, readonly hidden: boolean }> } };

export type ElearningMasterRankBoardQueryVariables = Exact<{
  limit?: number | null | undefined;
  tenantId?: string | null | undefined;
}>;


export type ElearningMasterRankBoardQuery = { readonly elearning: { readonly masterRankBoard: ReadonlyArray<{ readonly rank: number, readonly studentId: string, readonly name: string, readonly tierKey: string, readonly division: number | null, readonly lp: number, readonly challenger: boolean, readonly grandmaster: boolean, readonly isViewer: boolean, readonly frameKey: string | null, readonly schoolName: string | null, readonly className: string | null, readonly hidden: boolean }> } };

export type ElearningAssignmentXpPreviewQueryVariables = Exact<{
  assignmentId: string;
  tenantId?: string | null | undefined;
}>;


export type ElearningAssignmentXpPreviewQuery = { readonly elearning: { readonly assignmentXpPreview: { readonly counts: boolean, readonly accuracyXp: number, readonly speedXp: number, readonly speedMinAccuracyPct: number, readonly timeLimitMinutes: number | null, readonly secondsPerQuestion: number, readonly deadlineXp: number, readonly dueAt: string | null, readonly maxXp: number, readonly retryPct: number, readonly tierPct: number } } };

export type ElearningAssignmentRankChangesQueryVariables = Exact<{
  assignmentId: string;
  tenantId?: string | null | undefined;
}>;


export type ElearningAssignmentRankChangesQuery = { readonly elearning: { readonly assignmentRankChanges: ReadonlyArray<{ readonly id: string, readonly delta: number, readonly assignmentId: string | null, readonly assignmentTitle: string | null, readonly at: string, readonly lpAfter: number, readonly tierKey: string | null, readonly division: number | null, readonly kind: string, readonly run: number | null, readonly correctCount: number | null, readonly questionCount: number | null, readonly retryPct: number | null, readonly tierPct: number | null, readonly reasons: ReadonlyArray<{ readonly reason: string, readonly delta: number }> }> } };

export type ElearningMyFramesQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningMyFramesQuery = { readonly elearning: { readonly myFrames: { readonly selected: string | null, readonly frames: ReadonlyArray<{ readonly tierKey: string, readonly unlocked: boolean, readonly unlockedAt: string | null, readonly schoolYear: string | null }> } } };

export type ElearningSelectFrameMutationVariables = Exact<{
  tierKey?: string | null | undefined;
  tenantId?: string | null | undefined;
}>;


export type ElearningSelectFrameMutation = { readonly selectFrame: { readonly selected: string | null, readonly frames: ReadonlyArray<{ readonly tierKey: string, readonly unlocked: boolean, readonly unlockedAt: string | null, readonly schoolYear: string | null }> } };

export type ElearningAcknowledgeRankMoveMutationVariables = Exact<{
  id: string | number;
  tenantId?: string | null | undefined;
}>;


export type ElearningAcknowledgeRankMoveMutation = { readonly acknowledgeRankMove: boolean };

export type ElearningSelfPracticeCatalogQueryVariables = Exact<{
  tenantId?: string | null | undefined;
}>;


export type ElearningSelfPracticeCatalogQuery = { readonly elearning: { readonly selfPracticeCatalog: { readonly xpPerCorrect: number, readonly dailyCap: number, readonly earnedToday: number, readonly quizzes: ReadonlyArray<{ readonly quizId: string, readonly title: string | null, readonly subjectName: string | null, readonly levelName: string | null, readonly topicName: string | null, readonly topicNumber: number | null, readonly questionCount: number, readonly parts: ReadonlyArray<{ readonly part: number, readonly questionCount: number, readonly bestPercent: number | null, readonly runsThisWeek: number, readonly weekXpMax: number, readonly weekXpLeft: number }> }> } } };

export type ElearningSelfPracticePartQuestionIdsQueryVariables = Exact<{
  quizId: string;
  part: number;
  tenantId?: string | null | undefined;
}>;


export type ElearningSelfPracticePartQuestionIdsQuery = { readonly elearning: { readonly selfPracticePartQuestionIds: ReadonlyArray<string> } };

export type LcmsTrainingMonitorQueryVariables = Exact<{
  schoolId?: string | number | null | undefined;
  weeks?: number | null | undefined;
}>;


export type LcmsTrainingMonitorQuery = { readonly lms: { readonly trainingMonitor: { readonly topics: ReadonlyArray<string>, readonly studentTotal: number, readonly weeks: ReadonlyArray<{ readonly start: string, readonly end: string }>, readonly units: ReadonlyArray<{ readonly id: string, readonly name: string, readonly schoolId: string, readonly district: string | null, readonly schoolType: string | null, readonly classCount: number, readonly studentCount: number, readonly classesWithTeacher: number, readonly weeks: ReadonlyArray<{ readonly assigned: number, readonly done: number, readonly good: number, readonly weak: number, readonly scoreSum: number, readonly scored: number, readonly tasks: number, readonly onTime: number, readonly late: number, readonly practiceSum: number, readonly practiceCount: number, readonly testSum: number, readonly testCount: number, readonly turns: number, readonly excused: number, readonly absent: number, readonly lessons: number, readonly lessonsOnTime: number, readonly watch: number }>, readonly topics: ReadonlyArray<{ readonly assigned: number, readonly done: number, readonly good: number, readonly weak: number }>, readonly tiers: ReadonlyArray<{ readonly key: string, readonly students: number }>, readonly now: { readonly left: number, readonly joined: number, readonly absentOften: number, readonly idle: number, readonly lowScore: number, readonly watch: number, readonly assignments: number, readonly classesWithoutWork: number, readonly unmarkedLessons: number, readonly openQuestions: number, readonly classesOnPace: number, readonly classesSlightlyBehind: number, readonly classesFarBehind: number, readonly periodsBehind: number | null } }>, readonly lowestClasses: ReadonlyArray<{ readonly id: string, readonly name: string, readonly schoolId: string, readonly schoolName: string, readonly week: { readonly assigned: number, readonly done: number, readonly weak: number, readonly scoreSum: number, readonly scored: number, readonly turns: number, readonly excused: number, readonly absent: number } }>, readonly students: ReadonlyArray<{ readonly id: string, readonly name: string | null, readonly classId: string | null, readonly className: string | null, readonly schoolId: string, readonly schoolName: string | null, readonly absencePercent: number | null, readonly idleWeeks: number, readonly averagePercent: number | null, readonly absentOften: boolean, readonly idle: boolean, readonly lowScore: boolean }>, readonly teachers: ReadonlyArray<{ readonly id: string, readonly name: string, readonly missingReports: number, readonly classCount: number, readonly studentCount: number, readonly assigned: number, readonly done: number, readonly scoreSum: number, readonly scored: number }>, readonly live: { readonly now: number, readonly at: string, readonly hours: ReadonlyArray<{ readonly hour: number, readonly students: number }> }, readonly rules: { readonly goodPercent: number, readonly weakPercent: number, readonly absencePercent: number, readonly absenceMinimum: number, readonly idleWeeks: number, readonly signs: number, readonly signWeeks: number } } } };

export type LmsAttendanceWorkspaceQueryVariables = Exact<{
  input: AttendanceWorkspaceInput;
}>;


export type LmsAttendanceWorkspaceQuery = { readonly lms: { readonly attendanceWorkspace: { readonly tenantId: string, readonly classId: string, readonly subjectId: string, readonly from: string, readonly to: string, readonly records: ReadonlyArray<{ readonly id: string, readonly studentId: string, readonly subjectId: string, readonly attendanceDate: string, readonly lessonIndex: number, readonly status: string, readonly version: number, readonly updatedAt: string }> } } };

export type LmsGradebookWorkspaceQueryVariables = Exact<{
  input: GradebookWorkspaceInput;
}>;


export type LmsGradebookWorkspaceQuery = { readonly lms: { readonly gradebookWorkspace: { readonly tenantId: string, readonly classId: string, readonly subjectId: string, readonly columns: ReadonlyArray<{ readonly id: string, readonly label: string, readonly maxScore: number, readonly kind: string, readonly position: number, readonly version: number, readonly updatedAt: string }>, readonly scores: ReadonlyArray<{ readonly studentId: string, readonly columnId: string, readonly score: number, readonly maxScore: number, readonly version: number, readonly updatedAt: string }>, readonly notes: ReadonlyArray<{ readonly studentId: string, readonly classification: string | null, readonly classificationComment: string | null, readonly bonusScore: number | null, readonly version: number, readonly updatedAt: string }> } } };

export type LmsUpsertAttendanceMutationVariables = Exact<{
  input: UpsertAttendanceInput;
}>;


export type LmsUpsertAttendanceMutation = { readonly upsertAttendance: { readonly id: string, readonly studentId: string, readonly subjectId: string, readonly attendanceDate: string, readonly lessonIndex: number, readonly status: string, readonly version: number, readonly updatedAt: string } };

export type LmsUpsertGradebookScoreMutationVariables = Exact<{
  input: UpsertGradebookScoreInput;
}>;


export type LmsUpsertGradebookScoreMutation = { readonly upsertGradebookScore: { readonly studentId: string, readonly columnId: string, readonly score: number, readonly maxScore: number, readonly version: number, readonly updatedAt: string } };

export type LmsUpsertGradebookStudentNoteMutationVariables = Exact<{
  input: UpsertGradebookStudentNoteInput;
}>;


export type LmsUpsertGradebookStudentNoteMutation = { readonly upsertGradebookStudentNote: { readonly studentId: string, readonly classification: string | null, readonly classificationComment: string | null, readonly bonusScore: number | null, readonly version: number, readonly updatedAt: string } };

export type LmsDeleteGradebookScoreMutationVariables = Exact<{
  input: DeleteGradebookScoreInput;
}>;


export type LmsDeleteGradebookScoreMutation = { readonly deleteGradebookScore: boolean };

export type TeachingCalendarSideFieldsFragment = { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null };

export type TeachingCalendarTravelFieldsFragment = { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number };

export type TeachingCalendarConflictFieldsFragment = { readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null };

export type TeachingCalendarAccessFieldsFragment = { readonly teacherId: string, readonly teacherName: string, readonly weeklyPeriods: number, readonly lastPeriodDate: string | null, readonly schoolId: string, readonly schoolState: TeachingAccessState, readonly schoolRevokeOn: string | null, readonly classes: ReadonlyArray<{ readonly classId: string, readonly className: string, readonly state: TeachingAccessState, readonly revokeOn: string | null }> };

export type TeachingCalendarDraftResultFieldsFragment = { readonly version: number, readonly savedAt: string, readonly batch: { readonly id: string, readonly schoolId: string, readonly label: string, readonly status: TeachingScheduleStatus, readonly version: number, readonly periodTemplateId: string | null, readonly applyFrom: string | null, readonly repeatWeeks: number | null, readonly publishedAt: string | null, readonly affectedEventCount: number }, readonly rowIdMap: ReadonlyArray<{ readonly clientRowId: string, readonly eventId: string }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }>, readonly accessChanges: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly weeklyPeriods: number, readonly lastPeriodDate: string | null, readonly schoolId: string, readonly schoolState: TeachingAccessState, readonly schoolRevokeOn: string | null, readonly classes: ReadonlyArray<{ readonly classId: string, readonly className: string, readonly state: TeachingAccessState, readonly revokeOn: string | null }> }> };

export type TeachingCalendarSchoolRowFieldsFragment = { readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly conflictCount: number, readonly hasDraft: boolean, readonly periodCount: number };

export type TeachingCalendarTemplateFieldsFragment = { readonly id: string, readonly name: string, readonly periodsPerDay: number, readonly slots: ReadonlyArray<{ readonly periodNo: number, readonly session: TeachingSession, readonly startTime: string | null, readonly endTime: string | null }> };

export type TeachingCalendarSlotChangeFieldsFragment = { readonly applied: boolean, readonly blocking: boolean, readonly affectedCount: number, readonly events: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly version: number | null }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }> };

export type TeachingCalendarAssignmentFieldsFragment = { readonly schoolId: string, readonly schoolName: string, readonly templateId: string, readonly templateName: string, readonly effectiveFrom: string | null, readonly current: boolean };

export type TeachingCalendarDayLoadsQueryVariables = Exact<{
  from: string;
  to: string;
}>;


export type TeachingCalendarDayLoadsQuery = { readonly lcms: { readonly teachingScheduleDayLoads: ReadonlyArray<{ readonly date: string, readonly periods: number, readonly schools: number }> } };

export type TeachingCalendarOverviewSchoolsQueryVariables = Exact<{
  weekStart: string;
  search?: string | null | undefined;
  quick?: string | null | undefined;
  page: number;
  size: number;
}>;


export type TeachingCalendarOverviewSchoolsQuery = { readonly lcms: { readonly teachingScheduleOverviewSchools: { readonly total: number, readonly items: ReadonlyArray<{ readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly conflictCount: number, readonly hasDraft: boolean, readonly periodCount: number }>, readonly quickCounts: { readonly conflicts: number, readonly travel: number, readonly drafts: number, readonly empty: number } } } };

export type TeachingCalendarOverviewGridQueryVariables = Exact<{
  weekStart: string;
  schoolIds: ReadonlyArray<string | number> | string | number;
}>;


export type TeachingCalendarOverviewGridQuery = { readonly lcms: { readonly teachingScheduleOverviewGrid: { readonly weekStart: string, readonly template: { readonly id: string, readonly name: string, readonly periodsPerDay: number, readonly slots: ReadonlyArray<{ readonly periodNo: number, readonly session: TeachingSession, readonly startTime: string | null, readonly endTime: string | null }> }, readonly schools: ReadonlyArray<{ readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly conflictCount: number, readonly hasDraft: boolean, readonly periodCount: number }>, readonly cells: ReadonlyArray<{ readonly schoolId: string, readonly weekday: number, readonly periodNo: number, readonly eventId: string | null, readonly className: string | null, readonly roomName: string | null, readonly teacherName: string | null, readonly assistantName: string | null, readonly status: string | null, readonly conflictKinds: ReadonlyArray<TeachingScheduleConflictKind>, readonly note: string | null, readonly batchLabel: string | null }>, readonly holidays: ReadonlyArray<{ readonly date: string, readonly name: string, readonly kind: TeachingHolidayKind }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }> } } };

export type TeachingCalendarOverviewTeachersQueryVariables = Exact<{
  weekStart: string;
  search?: string | null | undefined;
  quick?: string | null | undefined;
  sort?: string | null | undefined;
  page: number;
  size: number;
}>;


export type TeachingCalendarOverviewTeachersQuery = { readonly lcms: { readonly teachingScheduleOverviewTeachers: { readonly total: number, readonly quickCounts: { readonly conflicts: number, readonly travel: number, readonly multiSchool: number, readonly overload: number, readonly empty: number }, readonly items: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly initials: string, readonly schoolCount: number, readonly conflictCount: number, readonly weeklyPeriods: number, readonly maxPeriods: number, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly revokeNotice: { readonly teacherId: string, readonly teacherName: string, readonly weeklyPeriods: number, readonly lastPeriodDate: string | null, readonly schoolId: string, readonly schoolState: TeachingAccessState, readonly schoolRevokeOn: string | null, readonly classes: ReadonlyArray<{ readonly classId: string, readonly className: string, readonly state: TeachingAccessState, readonly revokeOn: string | null }> } | null, readonly days: ReadonlyArray<{ readonly weekday: number, readonly schoolShortNames: ReadonlyArray<string>, readonly multiSchoolSameSession: boolean, readonly onLeave: boolean, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null }>, readonly slots: ReadonlyArray<{ readonly weekday: number, readonly periodNo: number, readonly eventIds: ReadonlyArray<string>, readonly classNames: ReadonlyArray<string>, readonly schoolShortNames: ReadonlyArray<string>, readonly conflict: boolean, readonly travel: boolean, readonly onLeave: boolean, readonly status: string | null, readonly roles: ReadonlyArray<TeachingScheduleRole> }> }> } } };

export type TeachingCalendarScheduleLoadSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type TeachingCalendarScheduleLoadSettingsQuery = { readonly lcms: { readonly teachingScheduleLoadSettings: { readonly loadWarn: number, readonly loadMax: number, readonly updatedAt: string | null } } };

export type TeachingCalendarUpdateScheduleLoadSettingsMutationVariables = Exact<{
  loadWarn: number;
  loadMax: number;
}>;


export type TeachingCalendarUpdateScheduleLoadSettingsMutation = { readonly updateTeachingScheduleLoadSettings: { readonly loadWarn: number, readonly loadMax: number, readonly updatedAt: string | null } };

export type TeachingCalendarSchoolPeriodAssignmentsQueryVariables = Exact<{
  schoolIds?: ReadonlyArray<string | number> | string | number | null | undefined;
}>;


export type TeachingCalendarSchoolPeriodAssignmentsQuery = { readonly lcms: { readonly schoolPeriodAssignments: ReadonlyArray<{ readonly schoolId: string, readonly schoolName: string, readonly templateId: string, readonly templateName: string, readonly effectiveFrom: string | null, readonly current: boolean }> } };

export type TeachingCalendarSaveSchoolPeriodTimesMutationVariables = Exact<{
  input: SaveSchoolPeriodTimesInput;
}>;


export type TeachingCalendarSaveSchoolPeriodTimesMutation = { readonly saveSchoolPeriodTimes: { readonly schoolId: string, readonly schoolName: string, readonly templateId: string, readonly templateName: string, readonly effectiveFrom: string | null, readonly current: boolean } };

export type TeachingCalendarReusePreviewQueryVariables = Exact<{
  input: TeachingScheduleReuseInput;
}>;


export type TeachingCalendarReusePreviewQuery = { readonly lcms: { readonly previewTeachingScheduleReuse: { readonly sourcePeriods: number, readonly totalToCreate: number, readonly perTeacher: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly periods: number }>, readonly excludedConflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }>, readonly weeks: ReadonlyArray<{ readonly weekStart: string, readonly weekEnd: string, readonly toCreate: number, readonly skipped: number, readonly conflicts: number, readonly holidays: ReadonlyArray<{ readonly date: string, readonly name: string }>, readonly conflictDetails: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }> }> } } };

export type TeachingCalendarReuseScheduleWeekMutationVariables = Exact<{
  input: TeachingScheduleReuseInput;
}>;


export type TeachingCalendarReuseScheduleWeekMutation = { readonly reuseTeachingScheduleWeek: { readonly version: number, readonly savedAt: string, readonly batch: { readonly id: string, readonly schoolId: string, readonly label: string, readonly status: TeachingScheduleStatus, readonly version: number, readonly periodTemplateId: string | null, readonly applyFrom: string | null, readonly repeatWeeks: number | null, readonly publishedAt: string | null, readonly affectedEventCount: number }, readonly rowIdMap: ReadonlyArray<{ readonly clientRowId: string, readonly eventId: string }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }>, readonly accessChanges: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly weeklyPeriods: number, readonly lastPeriodDate: string | null, readonly schoolId: string, readonly schoolState: TeachingAccessState, readonly schoolRevokeOn: string | null, readonly classes: ReadonlyArray<{ readonly classId: string, readonly className: string, readonly state: TeachingAccessState, readonly revokeOn: string | null }> }> } };

export type TeachingCalendarPeriodTemplatesQueryVariables = Exact<{ [key: string]: never; }>;


export type TeachingCalendarPeriodTemplatesQuery = { readonly lcms: { readonly teachingPeriodTemplates: ReadonlyArray<{ readonly id: string, readonly name: string, readonly periodsPerDay: number, readonly slots: ReadonlyArray<{ readonly periodNo: number, readonly session: TeachingSession, readonly startTime: string | null, readonly endTime: string | null }> }> } };

export type TeachingCalendarScheduleDraftQueryVariables = Exact<{
  batchId: string | number;
}>;


export type TeachingCalendarScheduleDraftQuery = { readonly lcms: { readonly teachingScheduleDraft: { readonly version: number, readonly savedAt: string, readonly batch: { readonly id: string, readonly schoolId: string, readonly label: string, readonly status: TeachingScheduleStatus, readonly version: number, readonly periodTemplateId: string | null, readonly applyFrom: string | null, readonly repeatWeeks: number | null, readonly publishedAt: string | null, readonly affectedEventCount: number }, readonly rowIdMap: ReadonlyArray<{ readonly clientRowId: string, readonly eventId: string }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }>, readonly accessChanges: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly weeklyPeriods: number, readonly lastPeriodDate: string | null, readonly schoolId: string, readonly schoolState: TeachingAccessState, readonly schoolRevokeOn: string | null, readonly classes: ReadonlyArray<{ readonly classId: string, readonly className: string, readonly state: TeachingAccessState, readonly revokeOn: string | null }> }> } } };

export type TeachingCalendarSaveScheduleDraftMutationVariables = Exact<{
  input: SaveTeachingScheduleDraftInput;
}>;


export type TeachingCalendarSaveScheduleDraftMutation = { readonly saveTeachingScheduleDraft: { readonly version: number, readonly savedAt: string, readonly batch: { readonly id: string, readonly schoolId: string, readonly label: string, readonly status: TeachingScheduleStatus, readonly version: number, readonly periodTemplateId: string | null, readonly applyFrom: string | null, readonly repeatWeeks: number | null, readonly publishedAt: string | null, readonly affectedEventCount: number }, readonly rowIdMap: ReadonlyArray<{ readonly clientRowId: string, readonly eventId: string }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }>, readonly accessChanges: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly weeklyPeriods: number, readonly lastPeriodDate: string | null, readonly schoolId: string, readonly schoolState: TeachingAccessState, readonly schoolRevokeOn: string | null, readonly classes: ReadonlyArray<{ readonly classId: string, readonly className: string, readonly state: TeachingAccessState, readonly revokeOn: string | null }> }> } };

export type TeachingCalendarPublishScheduleBatchV2MutationVariables = Exact<{
  batchId: string | number;
  expectedVersion: number;
}>;


export type TeachingCalendarPublishScheduleBatchV2Mutation = { readonly publishTeachingScheduleBatch: { readonly id: string, readonly schoolId: string, readonly label: string, readonly status: TeachingScheduleStatus, readonly version: number, readonly periodTemplateId: string | null, readonly applyFrom: string | null, readonly repeatWeeks: number | null, readonly publishedAt: string | null, readonly affectedEventCount: number } };

export type TeachingCalendarCancelScheduleBatchV2MutationVariables = Exact<{
  batchId: string | number;
  expectedVersion: number;
}>;


export type TeachingCalendarCancelScheduleBatchV2Mutation = { readonly cancelTeachingScheduleBatch: { readonly id: string, readonly schoolId: string, readonly label: string, readonly status: TeachingScheduleStatus, readonly version: number, readonly periodTemplateId: string | null, readonly applyFrom: string | null, readonly repeatWeeks: number | null, readonly publishedAt: string | null, readonly affectedEventCount: number } };

export type TeachingCalendarRenameScheduleBatchMutationVariables = Exact<{
  batchId: string | number;
  label: string;
  expectedVersion: number;
}>;


export type TeachingCalendarRenameScheduleBatchMutation = { readonly renameTeachingScheduleBatch: { readonly id: string, readonly schoolId: string, readonly label: string, readonly status: TeachingScheduleStatus, readonly version: number, readonly periodTemplateId: string | null, readonly applyFrom: string | null, readonly repeatWeeks: number | null, readonly publishedAt: string | null, readonly affectedEventCount: number } };

export type TeachingCalendarEditScheduleSlotMutationVariables = Exact<{
  input: EditTeachingScheduleSlotInput;
}>;


export type TeachingCalendarEditScheduleSlotMutation = { readonly editTeachingScheduleSlot: { readonly applied: boolean, readonly blocking: boolean, readonly affectedCount: number, readonly events: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly version: number | null }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }> } };

export type TeachingCalendarSwapScheduleTeacherMutationVariables = Exact<{
  input: SwapTeachingScheduleTeacherInput;
}>;


export type TeachingCalendarSwapScheduleTeacherMutation = { readonly swapTeachingScheduleTeacher: { readonly applied: boolean, readonly blocking: boolean, readonly affectedCount: number, readonly events: ReadonlyArray<{ readonly eventId: string, readonly date: string, readonly periodNo: number, readonly version: number | null }>, readonly conflicts: ReadonlyArray<{ readonly id: string, readonly kind: TeachingScheduleConflictKind, readonly severity: TeachingScheduleSeverity, readonly clientRowId: string | null, readonly weekday: number, readonly periodNo: number, readonly startTime: string | null, readonly endTime: string | null, readonly firstDate: string, readonly affectedWeeks: number, readonly totalWeeks: number, readonly message: string, readonly mine: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null }, readonly other: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null, readonly fix: { readonly kind: TeachingScheduleFixKind, readonly targetEventId: string | null, readonly targetClientRowId: string | null, readonly targetClassName: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly reason: string } | null }> } };

export type TeachingCalendarSlotOptionsQueryVariables = Exact<{
  schoolId: string | number;
  batchId?: string | number | null | undefined;
  date: string;
  periodNo: number;
  classId?: string | number | null | undefined;
  excludeEventId?: string | number | null | undefined;
}>;


export type TeachingCalendarSlotOptionsQuery = { readonly lcms: { readonly teachingScheduleSlotOptions: { readonly schoolName: string, readonly grade: number | null, readonly classes: ReadonlyArray<{ readonly classId: string, readonly className: string, readonly grade: number | null, readonly state: TeachingSlotOptionState, readonly busy: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null }>, readonly teachers: ReadonlyArray<{ readonly teacherId: string, readonly teacherName: string, readonly initials: string, readonly state: TeachingSlotOptionState, readonly weeklyPeriods: number, readonly taughtHereLastWeek: boolean, readonly classAccess: TeachingAccessState, readonly sameSchoolNeighbor: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly busy: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null, readonly travel: { readonly fromSchoolId: string, readonly fromSchoolShortName: string, readonly fromSchoolName: string, readonly toSchoolId: string, readonly toSchoolShortName: string, readonly toSchoolName: string, readonly previousEndTime: string, readonly gapMinutes: number, readonly requiredMinutes: number } | null, readonly leave: { readonly fromDate: string, readonly toDate: string, readonly part: string } | null }>, readonly rooms: ReadonlyArray<{ readonly roomId: string, readonly roomName: string, readonly seatCount: number | null, readonly state: TeachingSlotOptionState, readonly usualForClass: boolean, readonly busy: { readonly eventId: string | null, readonly teacherId: string | null, readonly teacherName: string | null, readonly classId: string | null, readonly className: string | null, readonly roomId: string | null, readonly roomName: string | null, readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly subjectName: string | null, readonly batchId: string | null, readonly batchLabel: string | null, readonly batchStatus: string | null, readonly createdByName: string | null, readonly createdByRole: string | null, readonly createdAt: string | null, readonly periodNo: number | null, readonly startTime: string | null, readonly endTime: string | null } | null }> } } };

export type TeachingCalendarSchoolTravelTimesQueryVariables = Exact<{
  search?: string | null | undefined;
  page: number;
  size: number;
}>;


export type TeachingCalendarSchoolTravelTimesQuery = { readonly lcms: { readonly schoolTravelTimes: ReadonlyArray<{ readonly minutes: number, readonly updatedAt: string | null, readonly schoolA: { readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly conflictCount: number, readonly hasDraft: boolean, readonly periodCount: number }, readonly schoolB: { readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly conflictCount: number, readonly hasDraft: boolean, readonly periodCount: number } }> } };

export type TeachingCalendarUpsertSchoolTravelTimeMutationVariables = Exact<{
  schoolAId: string | number;
  schoolBId: string | number;
  minutes: number;
}>;


export type TeachingCalendarUpsertSchoolTravelTimeMutation = { readonly upsertSchoolTravelTime: { readonly minutes: number, readonly updatedAt: string | null, readonly schoolA: { readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly conflictCount: number, readonly hasDraft: boolean, readonly periodCount: number }, readonly schoolB: { readonly schoolId: string, readonly schoolName: string, readonly schoolShortName: string, readonly conflictCount: number, readonly hasDraft: boolean, readonly periodCount: number } } };

export type TeachingCalendarDeleteSchoolTravelTimeMutationVariables = Exact<{
  schoolAId: string | number;
  schoolBId: string | number;
}>;


export type TeachingCalendarDeleteSchoolTravelTimeMutation = { readonly deleteSchoolTravelTime: boolean };
