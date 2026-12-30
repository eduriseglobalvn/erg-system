import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { newIdempotencyKey, timekeepingApi } from "../../api/timekeeping-api";
import { timekeepingKeys } from "../../api/timekeeping-query";
import { noAnswer, type SchoolPunchCommand, type SchoolPunchToday } from "../../api/timekeeping-types";

const NETWORK_MESSAGE = "Không kết nối được máy chủ. Bấm lại để thử lại, lượt chấm sẽ không bị trùng.";

/**
 * One Idempotency-Key per attempt, kept in the query cache until the server answers, so a retry after a lost
 * answer (even from a reopened screen) is not a second punch.
 */
export function useSchoolPunch() {
  const client = useQueryClient();
  const [error, setError] = useState("");
  const { mutate, isPending } = useMutation({
    meta: { silent: true },
    mutationFn: ({ body, key }: { body: SchoolPunchCommand; key: string; slot: readonly string[] }) => timekeepingApi.schoolPunch(body, key),
    onSuccess: (result, { slot }) => {
      client.removeQueries({ queryKey: slot });
      toast.success(result.messageVi ?? (result.direction === "OUT" ? "Đã chấm ra tại trường" : "Đã chấm vào tại trường"));
    },
    onError: (failure, { slot }) => {
      const status = (failure as { status?: number }).status ?? 0;
      const unknown = noAnswer(failure) || status >= 500;
      if (!unknown) client.removeQueries({ queryKey: slot });
      setError(unknown || !(failure instanceof Error) ? NETWORK_MESSAGE : failure.message);
    },
    // Success or refusal, what may be pressed next is the server's to say.
    onSettled: () => client.invalidateQueries({ queryKey: timekeepingKeys.today }),
  });
  const submit = (date: string, body: SchoolPunchCommand) => {
    const slot = ["timekeeping", "lost-school-punch", date, body.schoolId ?? "", body.direction ?? ""];
    const key = client.getQueryData<string>(slot) ?? newIdempotencyKey();
    client.setQueryData(slot, key);
    setError("");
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
    const ahead = key.split(",").map((value) => Number(value) - now().getTime()).filter((ms) => ms > 0);
    // Only today's windows matter; anything further than a day would also overflow the timer.
    const next = Math.min(...ahead);
    if (!(next < 86_400_000)) return;
    const timer = setTimeout(() => void refetch(), next + 1000);
    return () => clearTimeout(timer);
  }, [key, now, refetch]);
}
