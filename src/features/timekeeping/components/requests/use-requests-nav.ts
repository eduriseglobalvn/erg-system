import { useNavigate } from "@tanstack/react-router";

import { useTimekeepingPath } from "@/features/timekeeping/components/timekeeping-paths";
import type { RequestFormType } from "./request-model";

/** Moves between the views of /timekeeping/requests; every view is a search-param state of the one route. */
export function useRequestsNav() {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  const go = (query: string, replace?: boolean) => void navigate({ href: toPath(`/timekeeping/requests${query}`), replace });
  return {
    toList: (replace = false) => go("", replace),
    toPicker: () => go("?new="),
    toForm: (type: RequestFormType, date?: string) => go(`?new=${type}${date ? `&date=${date}` : ""}`, false),
    toEdit: (id: string) => go(`?edit=${encodeURIComponent(id)}`),
    toDetail: (id: string, replace = false) => go(`?id=${encodeURIComponent(id)}`, replace),
  };
}
