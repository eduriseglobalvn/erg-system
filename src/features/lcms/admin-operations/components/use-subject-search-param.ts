import { useCallback, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";

/** Selected subject kept in `?subject=` so a reload or a shared link reopens the same subject. */
export function useSubjectSearchParam(): [string, (subjectId: string) => void] {
  const search = useSearch({ strict: false }) as { subject?: unknown };
  const navigate = useNavigate();
  // The default search parser turns an all-digit id into a number.
  const [subjectId, setSubjectId] = useState(() => (search.subject == null ? "" : String(search.subject)));
  const select = useCallback(
    (next: string) => {
      setSubjectId(next);
      void navigate({ to: ".", search: (prev: Record<string, unknown>) => ({ ...prev, subject: next || undefined }), replace: true } as never);
    },
    [navigate],
  );
  return [subjectId, select];
}
