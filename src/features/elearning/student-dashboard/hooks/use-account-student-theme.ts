import { useCallback, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { activePreview } from "@/domain/seasonal/season-preview";
import { loadMyTheme, saveMyTheme, studentThemeKeys } from "@/features/elearning/student-dashboard/api/student-theme-api";
import { isStudentThemeChoice, useStudentTheme, type StudentThemeChoice } from "@/themes/student-theme-store";

/**
 * The student's colour scheme, kept on the account so it follows them to another device. The copy on this device
 * paints at once; the account's copy wins when it arrives.
 */
export function useAccountStudentTheme(accountId: string | undefined) {
  const local = useStudentTheme(accountId);
  const setLocal = local.onChange;
  const server = useQuery({
    queryKey: studentThemeKeys.mine(accountId ?? ""),
    queryFn: ({ signal }) => loadMyTheme(signal),
    enabled: Boolean(accountId),
    staleTime: Infinity,
    meta: { silent: true },
  });
  const save = useMutation({ mutationFn: saveMyTheme, meta: { silent: true } });

  useEffect(() => {
    if (!activePreview && isStudentThemeChoice(server.data)) setLocal(server.data);
  }, [server.data, setLocal]);

  const { mutate } = save;
  const onChange = useCallback(
    (next: StudentThemeChoice) => {
      setLocal(next);
      if (accountId && !activePreview) mutate(next);
    },
    [accountId, setLocal, mutate],
  );

  return { ...local, onChange };
}
