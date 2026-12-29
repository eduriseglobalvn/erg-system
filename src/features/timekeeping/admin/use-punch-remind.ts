import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { timekeepingAdminApi } from "../api/timekeeping-admin-api";
import { adminKeys } from "../api/timekeeping-admin-query";
import { timekeepingKeys } from "../api/timekeeping-query";
import { useServerClock } from "../hooks/use-server-clock";
import { useServerNow } from "../hooks/use-server-now";
import { requestErrorText } from "../components/requests/request-model";

const REMIND_KEY = [...timekeepingKeys.root, "admin", "remind"] as const;
type Press = { userId: string; name: string; key: string };

const pressKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

/** Server time for "N phút trước", refreshed every minute. */
export function useReminderNow(): Date {
  const clock = useServerClock();
  useServerNow(clock.now, 60_000);
  return clock.now();
}

/** Punch reminders from any list: only the person being sent is locked, and the board reloads afterwards. */
export function usePunchRemind() {
  const queryClient = useQueryClient();
  const sending = useMutationState({ filters: { mutationKey: REMIND_KEY, status: "pending" }, select: (m) => (m.state.variables as Press).userId });
  const { mutate } = useMutation({
    mutationKey: REMIND_KEY,
    meta: { silent: true },
    // offline must fail now, not wait and send later
    networkMode: "always",
    mutationFn: ({ userId, key }: Press) => timekeepingAdminApi.remind([userId], key),
    onSuccess: (result, { name }) => {
      if (result.sent) toast.success(`Đã nhắc ${name}`);
      else toast.error(`Chưa nhắc được ${name}. Người này có thể đã chấm công hoặc không nhận thông báo.`);
    },
    onError: (error) => toast.error(requestErrorText(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminKeys.todayRoot }),
  });
  return {
    remind(userId: string, name?: string | null) {
      // read from the cache, not from render state: a double press lands before the next render
      if (queryClient.isMutating({ mutationKey: REMIND_KEY, predicate: (m) => (m.state.variables as Press).userId === userId })) return;
      mutate({ userId, name: name || "người này", key: pressKey() });
    },
    isPending: (userId: string | null | undefined) => sending.includes(userId ?? ""),
  };
}
