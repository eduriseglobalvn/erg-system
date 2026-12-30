import type { LmsClassRoster } from "@/features/lms/api/lms-classroom-api";
import { isLmsEntity, type LmsStudent } from "@/features/lms/api/lms-graphql-shared";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";

const LmsClassRostersDocument = `
query LmsClassRosters($classIds: [ID!]!, $includeProgress: Boolean) {
  lms {
    classRosters(classIds: $classIds, includeProgress: $includeProgress) {
      id
      schoolId
      name
      grade
      students {
        id
        schoolId
        academicClassId
        studentCode
        fullName
        username
        authUserId
        email
        status
        updatedAt
        averagePercent
        completedAssignmentCount
        currentAssignmentTitle
        currentAttemptStatus
        loginDisabled
        withdrawalRequestedAt
        withdrawalReason
      }
    }
  }
}
`;

/** The backend takes this many classes per request. */
const ROSTER_BATCH = 100;

/** Every student of several classes in one request; `includeProgress` adds each student's scores and newest attempt. */
export async function loadLmsClassRosters(classIds: string[], includeProgress: boolean, signal?: AbortSignal): Promise<LmsClassRoster[]> {
  const rosters: LmsClassRoster[] = [];
  for (let start = 0; start < classIds.length; start += ROSTER_BATCH) {
    const response = await graphQlRequest<{ lms: { classRosters: ClassRosterRow[] } }, { classIds: string[]; includeProgress: boolean }>({
      operationName: "LmsClassRosters",
      portal: "lms",
      query: LmsClassRostersDocument,
      signal,
      tenantId: getDefaultTenantId(),
      variables: { classIds: classIds.slice(start, start + ROSTER_BATCH), includeProgress },
    });
    const rows = validateResponse(response, isLmsClassRostersResponse, "lms.class-rosters").lms.classRosters;
    rosters.push(...rows.map(({ students, ...classInfo }) => ({ classInfo, students: { items: students } })));
  }
  return rosters;
}

type ClassRosterRow = LmsClassRoster["classInfo"] & { students: LmsStudent[] };

function isLmsClassRostersResponse(value: unknown): value is { lms: { classRosters: ClassRosterRow[] } } {
  return isObject(value) && isObject(value.lms) && Array.isArray(value.lms.classRosters) &&
    value.lms.classRosters.every((row) => isLmsEntity(row) && Array.isArray((row as ClassRosterRow).students) && (row as ClassRosterRow).students.every(isLmsEntity));
}
