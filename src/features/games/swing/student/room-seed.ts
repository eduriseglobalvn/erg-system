// What the swing room tells the server, and what it reads back after a reload.
import { ROUND } from "@/features/games/climb/engine/climb-rounds";
import type { PlayerState, RoundData } from "@/features/games/game-types";
import type { SwingResume, SwingRound } from "@/features/games/swing/engine/swing-run";

/** The cliff of one room: every student of the room climbs the same rocks (FNV-1a). */
export function seedFromRoom(roomId: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < roomId.length; index += 1) {
    hash ^= roomId.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % 2 ** 31;
}

/** The infinite cliff has no stages: the height is the value. */
export function toProgress({ meters, hearts, phase }: { meters: number; hearts: number; phase: string }) {
  // The teacher screens know asked/hanging/idle; every other phase reads as climbing.
  return { value: meters, stage: 0, lives: hearts, activity: phase === "question" ? "asked" : phase };
}

const RESUMED_ROUNDS: readonly string[] = ["HEARTS", "FALL", "QUICK"];

/** The progress to send now, or null: nothing before the scene is ready (it would report 0 m and full hearts) and nothing unchanged. */
export function progressToSend({ sent, ...now }: { meters: number; hearts: number; phase: string; sent: string }, ready: boolean) {
  if (!ready) return null;
  const data = toProgress(now);
  const key = JSON.stringify(data);
  return key === sent ? null : { data, key };
}

/** Back in the room after a reload: carry on from the last reported height, inside the question still open. A fresh run asks START itself. */
export function firstSwing(me: Pick<PlayerState, "value" | "lives"> | null, round?: RoundData | null): SwingResume | undefined {
  if (round?.open && RESUMED_ROUNDS.includes(round.kind)) {
    const kind = round.kind as SwingRound;
    return { meters: Math.max(0, me?.value ?? 0), hearts: kind === "HEARTS" ? 0 : me?.lives || ROUND.hearts, round: kind };
  }
  // The first hold is already some meters up: a height alone does not mean the opening questions are done.
  if (round?.open && round.kind === "START") return undefined;
  if (!me?.value || me.value <= 0) return undefined;
  return { meters: me.value, hearts: me.lives || ROUND.hearts };
}
