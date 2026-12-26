import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { newIdempotencyKey } from "../../api/timekeeping-api";
import { usePunchMutation } from "../../api/timekeeping-query";
import { noAnswer, timekeepingErrorCode, type PunchDirection, type PunchInput, type PunchResult, type TodayView } from "../../api/timekeeping-types";

const NETWORK_MESSAGE = "Không kết nối được máy chủ. Bấm lại để thử lại, lượt chấm sẽ không bị trùng.";

/** Reuse the key when the outcome is unknown (no response, timeout, 5xx): the server replays the stored punch. */
const outcomeUnknown = (error: unknown) => noAnswer(error) || (error as { status: number }).status >= 500;

/** A punch sent with no answer yet: the server may or may not have stored it. */
type LostPunch = { date: string; direction: PunchDirection; key: string };

// In the query cache, so both punch screens see it and the key outlives a screen change; signing out clears the cache.
const LOST_PUNCH = ["timekeeping", "lost-punch"] as const;

/** The success to show when today's state holds the lost punch after all, else null. */
export function storedLostPunch(lost: LostPunch | null | undefined, today: TodayView | undefined): PunchResult | null {
  const punch = lost && today && lost.date === today.date ? (lost.direction === "IN" ? today.in : today.out) : undefined;
  return lost && punch ? { punch: { ...punch, direction: lost.direction }, verdict: punch.status } : null;
}

/** `stored` is the lost punch the server turns out to have; what to offer next is always the server's `nextDirection`. */
export function useLostPunch(today: TodayView | undefined) {
  const client = useQueryClient();
  const { data } = useQuery<LostPunch | null>({ queryKey: LOST_PUNCH, queryFn: () => null, enabled: false, initialData: null, gcTime: Infinity });
  return { stored: storedLostPunch(data, today), clear: () => client.setQueryData(LOST_PUNCH, null) };
}

/**
 * One Idempotency-Key per user attempt: kept from the moment of sending until the server answers, across
 * network errors and a left screen; dropped on success or on any answer it gave (so the next tap is a new attempt).
 * The key is only reused for the same day and direction: it is never carried over to a different punch.
 */
export function usePunchAttempt(onConsentRequired: () => void) {
  const mutation = usePunchMutation();
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const lostFor = (date: string, direction: PunchDirection) => {
    const lost = client.getQueryData<LostPunch | null>(LOST_PUNCH);
    return lost?.date === date && lost.direction === direction ? lost : null;
  };

  const submit = async (input: PunchInput, date: string): Promise<PunchResult | null> => {
    const key = lostFor(date, input.direction)?.key ?? newIdempotencyKey();
    setError(null);
    client.setQueryData(LOST_PUNCH, { date, direction: input.direction, key });
    try {
      const result = await mutation.mutateAsync({ input, idempotencyKey: key });
      client.setQueryData(LOST_PUNCH, null);
      return result;
    } catch (failure) {
      if (!outcomeUnknown(failure)) client.setQueryData(LOST_PUNCH, null);
      if (timekeepingErrorCode(failure) === "FACE_CONSENT_REQUIRED") onConsentRequired();
      else {
        setError(noAnswer(failure) || !(failure instanceof Error) ? NETWORK_MESSAGE : failure.message);
      }
      return null;
    }
  };

  return { submit, error, isRetry: (date: string, direction: PunchDirection) => Boolean(lostFor(date, direction)) };
}
