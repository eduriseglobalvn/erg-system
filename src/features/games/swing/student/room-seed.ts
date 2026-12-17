// What the swing room tells the server, and what it reads back after a reload.
import { ROUND } from "@/features/games/climb/engine/climb-rounds";
import type { PlayerState } from "@/features/games/game-types";
import type { SwingResume } from "@/features/games/swing/engine/swing-run";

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
  return { value: meters, stage: 0, lives: hearts, activity: phase };
}

/** Back in the room after a reload: carry on from the last reported height. */
export function firstSwing(me: Pick<PlayerState, "value" | "lives"> | null): SwingResume | undefined {
  if (!me?.value || me.value <= 0) return undefined;
  return { meters: me.value, hearts: me.lives || ROUND.hearts };
}
