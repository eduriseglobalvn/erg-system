import { graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";

/** "Gán lớp phụ trách": one row per (class, teacher) of the school, plus the teacher accounts that can be picked. */
export type SchoolClassTeachers = {
  assignments: Array<{ classId: string; teacherUserId: string; teacherName: string }>;
  candidates: Array<{ id: string; fullName: string; email?: string | null }>;
  /** Every school a teacher is in charge of classes in (schools the signed-in manager may see). */
  teacherSchools: Array<{ teacherUserId: string; schoolId: string; schoolName: string; classNames: string[] }>;
};

const CLASS_TEACHERS_QUERY = `
  query LcmsSchoolClassTeachers($input: SchoolClassTeachersInput!) {
    lcms {
      schoolClassTeachers(input: $input) {
        assignments { classId teacherUserId teacherName }
        candidates { id fullName email }
        teacherSchools { teacherUserId schoolId schoolName classNames }
      }
    }
  }
`;
const SET_TEACHER_CLASSES_MUTATION = `
  mutation LcmsSetSchoolTeacherClasses($input: SetSchoolTeacherClassesInput!) {
    setSchoolTeacherClasses(input: $input)
  }
`;

export async function getSchoolClassTeachers(schoolId: string, signal?: AbortSignal) {
  const data = await graphQlRequest<{ lcms: { schoolClassTeachers: SchoolClassTeachers } }, { input: { schoolId: string } }>({
    operationName: "LcmsSchoolClassTeachers",
    portal: "lcms",
    query: CLASS_TEACHERS_QUERY,
    signal,
    variables: { input: { schoolId } },
  });
  return validateResponse(data, isClassTeachersResponse, "lcms.school-class-teachers").lcms.schoolClassTeachers;
}

/** Replaces the classes of this school the teacher is in charge of. */
export async function setSchoolTeacherClasses(schoolId: string, teacherUserId: string, classIds: string[]) {
  await graphQlRequest<{ setSchoolTeacherClasses: string[] }, { input: { schoolId: string; teacherUserId: string; classIds: string[] } }>({
    operationName: "LcmsSetSchoolTeacherClasses",
    portal: "lcms",
    query: SET_TEACHER_CLASSES_MUTATION,
    variables: { input: { schoolId, teacherUserId, classIds } },
  });
}

function isClassTeachersResponse(value: unknown): value is { lcms: { schoolClassTeachers: SchoolClassTeachers } } {
  return isObject(value) && isObject(value.lcms) && isObject(value.lcms.schoolClassTeachers) &&
    Array.isArray(value.lcms.schoolClassTeachers.assignments) && Array.isArray(value.lcms.schoolClassTeachers.candidates) &&
    Array.isArray(value.lcms.schoolClassTeachers.teacherSchools);
}
