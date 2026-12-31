import { useMutation } from "@tanstack/react-query";

import { createSchool, updateSchool } from "@/features/lcms/school-management/api/school-management-api";
import { isNameTaken, isStaleSchool, locationToSend, NAME_TAKEN } from "@/features/lcms/school-management/types/school-draft";
import type { PartnerSchool, SchoolDraft } from "@/features/lcms/school-management/types/school-management-types";
import { ApiClientError } from "@/lib/api-client";
import { reportUnhandledMutationError } from "@/lib/query-client";

/** Creates or updates a school with its location. */
export function useSaveSchool(schools: PartnerSchool[]) {
  return useMutation({
    // The information step says itself that the school changed elsewhere; every other failure still toasts.
    onError: (error, { conflictShownHere }) => { if (!(conflictShownHere && (isStaleSchool(error) || isNameTaken(error)))) reportUnhandledMutationError(error, {}); },
    mutationFn: async ({ draft, schoolId, version }: { draft: SchoolDraft; schoolId?: string; version?: number; conflictShownHere?: boolean }) => {
      try {
        const location = locationToSend(draft, schools.find((school) => school.id === schoolId));
        return await (schoolId ? updateSchool(schoolId, version, draft, location) : createSchool(draft, location));
      } catch (error) {
        // Trùng tên cũng là 409 CONFLICT, chỉ khác ở câu server gửi.
        if (error instanceof ApiClientError && error.status === 409 && /Tên trường đã tồn tại|name already exists/i.test(error.message)) {
          throw new ApiClientError("Tên trường đã tồn tại. Vui lòng nhập tên khác.", NAME_TAKEN, error.status, undefined, error.requestId);
        }
        throw error;
      }
    },
  });
}
