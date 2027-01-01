import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

import { invalidateIam } from "@/features/iam/hooks/use-iam-queries";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import { refreshMyAccess } from "@/platform/auth/access/my-access-store";

/**
 * A write of the access console. Any of them can change members, roles, screens and the overview at once, so all IAM
 * queries are refreshed. `showError: false` when the caller shows the error in place (dialog, conflict banner).
 * `forget`: the query of the thing a delete removed, dropped first so the refresh does not ask for it again.
 */
export function useIamCommand<TInput, TResult>(run: (input: TInput) => Promise<TResult>, { forget, showError = true, success }: { forget?: QueryKey; showError?: boolean; success?: string } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      if (success) toast.success(success);
      if (forget) client.removeQueries({ queryKey: forget });
      void invalidateIam(client);
      // The write may have changed what the person at the screen may open.
      void refreshMyAccess();
    },
    onError: (error) => {
      if (showError) toast.error(iamErrorText(error));
    },
  });
}
