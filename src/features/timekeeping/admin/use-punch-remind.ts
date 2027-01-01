import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { timekeepingAdminApi } from "../api/timekeeping-admin-api";
import { newIdempotencyKey } from "../api/timekeeping-api";
import { adminKeys } from "../api/timekeeping-admin-query";
import { timekeepingKeys } from "../api/timekeeping-query";
import { useServerClock } from "../hooks/use-server-clock";
import { useServerNow } from "../hooks/use-server-now";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { requestErrorText } from "../components/requests/request-model";

const REMIND_KEY = [...timekeepingKeys.root, "admin", "remind"] as const;
type Press = { userId: string; name: string; key: string };

/** Server time for "N phút trước", refreshed every minute. The clock belongs to people who punch; others get device time. */
export function useReminderNow(): Date {
  const clock = useServerClock(useMyAccess().mayRead("timekeeping.self"));
  useServerNow(clock.now, 60_000);
  return clock.now();
}

/** Punch reminders from any list: only the person being sent is locked, and the board reloads afterwards. */
export function usePunchRemind() {
  const canRemind = useMyAccess().canButton("admin.timekeeping", "edit");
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
      else toast.error(`Chưa nhắc được ${name}. Người này hiện không cần chấm vào hoặc không nhận được thông báo.`);
    },
    onError: (error) => toast.error(requestErrorText(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminKeys.todayRoot }),
  });
  return {
    /** Reminding is part of «Sửa công» on the server. */
    canRemind,
    remind(userId: string, name?: string | null) {
      // read from the cache, not from render state: a double press lands before the next render
      if (queryClient.isMutating({ mutationKey: REMIND_KEY, predicate: (m) => (m.state.variables as Press).userId === userId })) return;
      mutate({ userId, name: name || "người này", key: newIdempotencyKey() });
    },
    isPending: (userId: string | null | undefined) => sending.includes(userId ?? ""),
  };
}
