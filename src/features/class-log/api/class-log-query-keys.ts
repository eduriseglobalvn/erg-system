export const classLogQueryKeys = {
  all: ["class-log"] as const,
  teacherWeek: (weekStart: string, session: string, status: string) => ["class-log", "teacher-week", weekStart, session, status] as const,
  teacherWeekRoot: ["class-log", "teacher-week"] as const,
  classWeek: (classId: string, weekStart: string) => ["class-log", "class-week", classId, weekStart] as const,
  classYear: (classId: string, date: string, subjectId: string) => ["class-log", "class-year", classId, date, subjectId] as const,
  changes: (weekStart: string, classId: string) => ["class-log", "changes", weekStart, classId] as const,
  review: (weekStart: string, schoolId: string, teacherId: string) => ["class-log", "review", weekStart, schoolId, teacherId] as const,
  reviewChanges: (weekStart: string, schoolId: string, teacherId: string) => ["class-log", "review-changes", weekStart, schoolId, teacherId] as const,
  reopenRequests: ["class-log", "reopen-requests"] as const,
  schoolWeekNo: (weekStart: string, schoolId: string) => ["class-log", "school-week-no", weekStart, schoolId] as const,
  curriculum: (classId: string, subjectId: string) => ["class-log", "curriculum", classId, subjectId] as const,
};
