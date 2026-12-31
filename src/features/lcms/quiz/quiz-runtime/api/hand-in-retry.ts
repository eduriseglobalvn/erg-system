import { ApiClientError } from "@/lib/api-client/errors";

/** Upper bound of the random wait before each automatic hand-in retry, in milliseconds. */
export const HAND_IN_RETRY_WAITS_MS = [3_000, 6_000, 12_000, 20_000] as const;
// A busy or restarting server (5xx, timeout) and a dropped connection are worth another try; 4xx is an answer.
const HAND_IN_RETRY_STATUSES = new Set([0, 408, 500, 502, 503, 504]);

/**
 * When a whole class hands in at the same second (time up), the server can refuse some hand-ins for a moment.
 * The answers are still on the device, so the hand-in is sent again by itself, with the same idempotency key (the
 * server replays a hand-in it already stored). Random waits spread the class out instead of retrying together.
 */
export async function withHandInRetries<T>(send: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await send();
    } catch (error) {
      const ceiling = HAND_IN_RETRY_WAITS_MS[attempt];
      const offline = typeof navigator !== "undefined" && navigator.onLine === false;
      if (ceiling === undefined || offline || !(error instanceof ApiClientError) || !HAND_IN_RETRY_STATUSES.has(error.status)) {
        throw error;
      }
      const waitMs = ceiling / 2 + Math.random() * (ceiling / 2);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}
