import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { newIdempotencyKey, timekeepingApi } from "../../api/timekeeping-api";
import { timekeepingKeys } from "../../api/timekeeping-query";
import { hhmm } from "./punch-format";
import { noAnswer, type SchoolPunchCommand, type SchoolPunchToday } from "../../api/timekeeping-types";

const NETWORK_MESSAGE = "Không kết nối được máy chủ. Bấm lại để thử lại, lượt chấm sẽ không bị trùng.";

/**
 * One Idempotency-Key per attempt, kept in the query cache until the server answers, so a retry after a lost
 * answer (even from a reopened screen) is not a second punch.
 */
export function useSchoolPunch() {
  const client = useQueryClient();
  // The direction goes with it: once today shows that punch, the message is out of date.
  const [error, setError] = useState<{ direction: SchoolPunchCommand["direction"]; message: string }>();
  // isPending reaches the button a tick late; this closes it at the press.
  const sending = useRef(false);
  const { mutate, isPending } = useMutation({
    meta: { silent: true },
    mutationFn: ({ body, key }: { body: SchoolPunchCommand; key: string; slot: readonly string[] }) => timekeepingApi.schoolPunch(body, key),
    onSuccess: (result, { slot }) => {
      client.removeQueries({ queryKey: slot });
      // Not `messageVi`: it does not say which punch this was, and the daily card right below says «Chưa chấm».
      const time = hhmm(result.serverTime);
      const late = result.direction !== "OUT" && (result.lateMinutes ?? 0) > 0 ? ` · trễ ${result.lateMinutes} phút` : "";
      toast.success(`Đã chấm ${result.direction === "OUT" ? "ra" : "vào"} tại trường${time ? ` lúc ${time}` : ""}${late}`);
    },
    onError: (failure, { body, slot }) => {
      const status = (failure as { status?: number }).status ?? 0;
      const unknown = noAnswer(failure) || status >= 500;
      if (!unknown) client.removeQueries({ queryKey: slot });
      setError({ direction: body.direction, message: unknown || !(failure instanceof Error) ? NETWORK_MESSAGE : failure.message });
    },
    // Success or refusal, what may be pressed next is the server's to say.
    onSettled: () => {
      sending.current = false;
      return client.invalidateQueries({ queryKey: timekeepingKeys.today });
    },
  });
  const submit = (date: string, body: SchoolPunchCommand) => {
    if (sending.current) return;
    sending.current = true;
    const slot = ["timekeeping", "lost-school-punch", date, body.schoolId ?? "", body.direction ?? ""];
    const key = client.getQueryData<string>(slot) ?? newIdempotencyKey();
    client.setQueryData(slot, key);
    setError(undefined);
    mutate({ body, key, slot });
  };
  return { submit, error, isPending };
}

/** Reads `today` again at the next of these instants, so a block opens and closes on time. */
export function useRefetchAt(schools: readonly SchoolPunchToday[] | undefined, now: () => Date, refetch: () => unknown) {
  const instants = (schools ?? [])
    .flatMap((s) => [s.inOpensAt, s.periodStart, s.inClosesAt, s.outClosesAt])
    .map((value) => Date.parse(value ?? ""))
    .filter((value) => !Number.isNaN(value));
  const key = instants.join();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Armed again after each instant: the answer may be the same windows, which would not re-run this effect.
    const arm = () => {
      const next = Math.min(...key.split(",").map((value) => Number(value) - now().getTime() + 1000).filter((ms) => ms > 1000));
      // Only today's windows matter; anything further than a day would also overflow the timer.
      if (next < 86_400_000) timer = setTimeout(() => { void refetch(); arm(); }, next);
    };
    arm();
    return () => clearTimeout(timer);
  }, [key, now, refetch]);
}
