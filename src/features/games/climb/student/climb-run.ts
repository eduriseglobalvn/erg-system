// Where a student's climb stands: which stage, and how it goes on after a reload or after a mate who went ahead.
import { CLIMB_MAPS, type MapId } from "@/features/games/climb/engine/climb-level";
import { inThrees, LEVELS, repeats, ROUND, type LevelId, type RoundKind } from "@/features/games/climb/engine/climb-rounds";
import type { ClimbSetup } from "@/features/games/climb/engine/climb-scene";
import { STAGE_METERS } from "@/features/games/climb/ui/map-names";
import type { GameSettings, GameTeam, PlayerState, RoundData } from "@/features/games/game-types";

export type ClimbRun = { stage: number; setup: Pick<ClimbSetup, "resume" | "board"> };

const MAX_STAGE = 999;

/** The match as the server remembers it: the start of the climb, or the place where a reloaded page goes on. */
export function firstRun(me: PlayerState, round: RoundData | null): ClimbRun {
  const stage = me.stage ?? 0;
  const meters = Math.max(0, (me.value ?? 0) - stage * STAGE_METERS);
  const start = { stage, setup: {} };
  // The kinds are the engine's own: the server only hands them back.
  const resume = { meters, hearts: me.lives || ROUND.hearts };
  const kind = round?.kind as RoundKind;
  // A closed round without a right answer paid nothing: it is still to be done.
  const again = round !== null && !round.open && repeats(kind, round.marks.filter(Boolean).length);
  if (round?.open || again) return { stage, setup: { resume: { ...resume, round: kind, ...(again && { again }) } } };
  if (meters > 0) return { stage, setup: { resume } };
  if (round?.kind === "START") {
    // Has been higher in this stage: the launch was paid, the player fell back down since.
    const launched = (me.score ?? 0) > stage * STAGE_METERS;
    return { stage, setup: { resume: launched ? resume : { ...resume, opening: inThrees(round.marks.filter(Boolean).length, round.total) } } };
  }
  return start;
}

/** Map of the first stage; a map this build does not know yet opens on snow. */
export function firstMap(settings: GameSettings | null): MapId {
  const map = settings?.options.map;
  return map && map in CLIMB_MAPS ? (map as MapId) : "snow";
}

/** The level the teacher chose, or null while the server does not offer levels yet: then every round has three questions. */
export function levelOf(settings: GameSettings | null): LevelId | null {
  const level = settings?.options.level;
  return level && level in LEVELS ? (level as LevelId) : null;
}

export const ledgesOf = (map: MapId) => CLIMB_MAPS[map].path.length + CLIMB_MAPS[map].side.length;

/** The stage a message of a mate belongs to, or null when it has none: it comes from another student's browser. */
export function stageOf(message: unknown): number | null {
  if (typeof message !== "object" || message === null) return null;
  const { stage } = message as { stage?: unknown };
  return typeof stage === "number" && Number.isInteger(stage) && stage >= 0 && stage <= MAX_STAGE ? stage : null;
}

export const myTeam = (teams: readonly GameTeam[], playerId: string | undefined) => teams.find(({ members }) => members.some((member) => member.playerId === playerId));

