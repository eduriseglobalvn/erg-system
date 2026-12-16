// What the teacher sees of a climbing room, and the rules that rank and group it. No React here.
import type { MapId } from "@/features/games/climb/engine/climb-level";
import type { RoomStatus } from "@/features/games/game-types";

/** The teacher picks the mode. ROPE (in pairs) and TEAM keep every rule of SOLO and add their own. */
export type ClimbMode = "SOLO" | "ROPE" | "TEAM";
export type ClimberStatus = "climbing" | "asked" | "hanging" | "idle" | "offline";

export const MODES: Record<ClimbMode, { name: string; group: string; hint: string }> = {
  SOLO: { name: "Chơi đơn", group: "", hint: "Ai nấy leo, xếp hạng theo độ cao tốt nhất." },
  ROPE: { name: "Chơi đôi", group: "Cặp", hint: "Máy ghép cặp ngẫu nhiên, hai bạn nối nhau bằng dây. Điểm cặp tính theo bạn thấp hơn." },
  TEAM: { name: "Chơi đội", group: "Đội", hint: "Máy chia đội ngẫu nhiên 3–5 bạn. Điểm đội là độ cao trung bình." },
};

export const STATUS_NAMES: Record<ClimberStatus, string> = { climbing: "Đang leo", asked: "Đang trả lời", hanging: "Đang treo dây", idle: "Đứng yên", offline: "Mất kết nối" };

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

export type ClimbRoom = {
  phase: RoomStatus;
  code: string;
  quizTitle: string;
  className: string;
  classSize: number;
  questionCount: number;
  missing: readonly string[];
  mode: ClimbMode;
  map: MapId;
  /** How long the match lasts, set by the teacher. */
  minutes: number;
  climbers: readonly RoomClimber[];
  /** Most missed questions, worst first. */
  worst: readonly { id: string; title: string; players: number }[];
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

/** A random group number (from 1) for each of `count` players: teams of 3 to 5, pairs with one trio when the count is odd, nobody alone. */
export function splitGroups(count: number, mode: ClimbMode, random: () => number = Math.random): number[] {
  const groups = Math.max(1, mode === "ROPE" ? Math.floor(count / 2) : Math.round(count / 4));
  return Array.from({ length: count }, (_, index) => ({ no: (index % groups) + 1, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ no }) => no);
}

const GROUP_LIMITS = { TEAM: [3, 5], ROPE: [2, 3] } as const;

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
