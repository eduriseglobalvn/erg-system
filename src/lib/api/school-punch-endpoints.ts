import { encodeApiPathSegment, type ContractPath } from "@/lib/api/contract-types";

// Apart from API_ENDPOINTS so these stay in the timekeeping chunk: the registry ships in the app shell, which is at its size budget.
const timekeepingRoot = "/api/v1/timekeeping";

export const SCHOOL_PUNCH_ADMIN_ENDPOINTS = {
  schoolPunches: "/api/v1/timekeeping/admin/school-punches" satisfies ContractPath,
  schoolAssignments: "/api/v1/timekeeping/admin/school-assignments" satisfies ContractPath,
  schoolAssignment: (id: string) => `${timekeepingRoot}/admin/school-assignments/${encodeApiPathSegment(id)}` as ContractPath,
  schoolAssignmentStop: (id: string) => `${timekeepingRoot}/admin/school-assignments/${encodeApiPathSegment(id)}/stop` as ContractPath,
  schoolAssignmentCandidates: "/api/v1/timekeeping/admin/school-assignments/candidates" satisfies ContractPath,
  schoolAssignmentPeriodOptions: "/api/v1/timekeeping/admin/school-assignments/period-options" satisfies ContractPath,
} as const;
