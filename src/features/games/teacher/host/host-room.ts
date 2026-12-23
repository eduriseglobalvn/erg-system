// What the teacher sees of a game room, and the rules that rank and group it. No React here.
import type { RoomStatus } from "@/features/games/game-types";

/** The teacher picks the mode. ROPE (in pairs) and TEAM keep every rule of SOLO and add their own. */
export type ClimbMode = "SOLO" | "ROPE" | "TEAM";
export type ClimberStatus = "climbing" | "asked" | "hanging" | "idle" | "offline";

export const MODES: Record<ClimbMode, { name: string; group: string; hint: string }> = {
  SOLO: { name: "Chơi đơn", group: "", hint: "Ai nấy leo, xếp hạng theo độ cao tốt nhất." },
  ROPE: { name: "Chơi đôi", group: "Cặp", hint: "Máy ghép cặp ngẫu nhiên, hai bạn nối nhau bằng dây. Điểm cặp tính theo bạn thấp hơn." },
  TEAM: { name: "Chơi đội", group: "Đội", hint: "Máy chia đội ngẫu nhiên, ai leo nấy. Điểm đội là độ cao trung bình." },
};

export const STATUS_NAMES: Record<ClimberStatus, string> = { climbing: "Đang leo", asked: "Đang trả lời", hanging: "Đang treo dây", idle: "Đứng yên", offline: "Mất kết nối" };

/**
 * The words of a game on the shared teacher screens. The climbing games leave it out; a game that counts something
 * other than meters, or calls its groups something else, hands its own.
 */
export type HostCopy = {
  /** After every score, e.g. "m". */
  unit: string;
  /** After "Top 5", e.g. "leo cao nhất". */
  top: string;
  /** Column heads of the score now and the best score. */
  now: string;
  best: string;
  /** Column of `hearts`; `of` is the most there can be, left out when there is no limit. */
  lives: { label: string; of?: number };
  /** Status of a player who is simply playing. */
  playing: string;
  modes?: Partial<Record<ClimbMode, { name: string; group: string }>>;
};

export const CLIMB_COPY: HostCopy = { unit: "m", top: "leo cao nhất", now: "Đang ở", best: "Cao nhất", lives: { label: "Tim", of: 3 }, playing: STATUS_NAMES.climbing };

type Worded = { mode: ClimbMode; copy?: HostCopy };
export const hostCopy = ({ copy }: Pick<Worded, "copy">) => copy ?? CLIMB_COPY;
/** "Đội", "Cặp" or the game's own word; empty in SOLO. */
export const groupWord = ({ mode, copy }: Worded) => copy?.modes?.[mode]?.group ?? MODES[mode].group;
export const modeName = ({ mode, copy }: Worded) => copy?.modes?.[mode]?.name ?? MODES[mode].name;
export const statusName = (status: ClimberStatus, copy?: HostCopy) => (status === "climbing" ? hostCopy({ copy }).playing : STATUS_NAMES[status]);

export type RoomClimber = {
  id: string;
  name: string;
  /** Number of the team or pair; not used in SOLO. */
  group: number;
  /** Meters over all stages: now and the best of the match. */
  height: number;
  best: number;
  hearts: number;
  correct: number;
  answered: number;
  status: ClimberStatus;
  /** Titles of the questions this student got wrong. */
  wrong: readonly string[];
};

export type HostRoom = {
  phase: RoomStatus;
  code: string;
  quizTitle: string;
  className: string;
  classSize: number;
  questionCount: number;
  missing: readonly string[];
  mode: ClimbMode;
  /** Wanted size of a team; only used in TEAM. */
  teamSize: number;
  /** How long the match lasts, set by the teacher. */
  minutes: number;
  climbers: readonly RoomClimber[];
  /** Most missed questions, worst first. */
  worst: readonly { id: string; title: string; players: number }[];
  copy?: HostCopy;
};

export type ClimbGroup = { no: number; score: number; members: RoomClimber[] };

/** Best height, then right answers, then the name. */
export function rankClimbers(climbers: readonly RoomClimber[]): RoomClimber[] {
  return [...climbers].sort((a, b) => b.best - a.best || b.correct - a.correct || a.name.localeCompare(b.name, "vi"));
}

/** Groups, best first. A team scores its average, so a bigger team gains nothing; a pair scores its lower member, without one who is away. */
export function rankGroups(mode: ClimbMode, climbers: readonly RoomClimber[]): ClimbGroup[] {
  const byNumber = new Map<number, RoomClimber[]>();
  for (const climber of climbers) byNumber.set(climber.group, [...(byNumber.get(climber.group) ?? []), climber]);
  return [...byNumber]
    .map(([no, members]) => {
      const present = members.filter(({ status }) => status !== "offline" && status !== "idle");
      const heights = (mode === "ROPE" && present.length > 0 ? present : members).map((member) => member.best);
      const score = mode === "ROPE" ? Math.min(...heights) : Math.round(heights.reduce((sum, best) => sum + best, 0) / heights.length);
      return { no, score, members: rankClimbers(members) };
    })
    .sort((a, b) => b.score - a.score || a.no - b.no);
}

/** The server draws the groups as close to the wanted size as the class allows; moving players by hand may break these. */
export const GROUP_LIMITS = { TEAM: [2, 6], ROPE: [2, 3] } as const;
export const TEAM_SIZES = [3, 4, 5] as const;

/** Numbers of the groups that are too small or too big for the mode. */
export function badGroups(mode: ClimbMode, climbers: readonly RoomClimber[]): number[] {
  if (mode === "SOLO") return [];
  const [least, most] = GROUP_LIMITS[mode];
  return rankGroups(mode, climbers).filter(({ members }) => members.length < least || members.length > most).map(({ no }) => no).sort((a, b) => a - b);
}

/** Why the teacher should look after this student, or null. */
export function concern(climber: RoomClimber): string | null {
  if (climber.status === "offline") return "Mất kết nối";
  if (climber.status === "idle") return "Đứng yên lâu";
  if (climber.answered >= 6 && climber.correct / climber.answered < 0.4) return `Mới đúng ${climber.correct}/${climber.answered} câu`;
  return null;
}
