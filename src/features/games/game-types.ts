import type { Question } from "@/domain/quiz/types";

// Contract: wayground/HOP_DONG_API.md. Keep names in step with the backend.

export type GameType = "HACK" | "CLIMB" | "SWING" | "TOWN";
export type RoomStatus = "LOBBY" | "COUNTDOWN" | "RUNNING" | "PAUSED" | "ENDING" | "ENDED" | "CANCELLED";
export type GameScreen = "LOBBY" | "COUNTDOWN" | "QUESTION" | "EXPLAIN" | "HACK_TYPE" | "HACK_TARGET" | "DONE_WAITING" | "PLAYING" | "ENDED";

export type RoomRules = {
  allowHack: boolean;
  emergencyPatch: boolean;
  showLeaderboard: boolean;
  showSolution: boolean;
  allowLateJoin: boolean;
  questionOrder: "RANDOM" | "LESSON" | "WRONG_FIRST";
};

export type QuestionSet = "ALL" | "CLASS_WRONG";

/** How a room is played: the modes, group sizes and option values of a game are in the backend's games/<TYPE>.json. */
export type GameSettings = { mode: string; /** 0 when everybody plays alone. */ groupSize: number; minutes: number; options: Record<string, string> };

/** A set of questions the client asked for; `marks` holds the answers so far. Games without rounds never get one. */
export type RoundData = { no: number; kind: string; total: number; marks: boolean[]; open: boolean };

export type GameTeam = { no: number; members: { playerId: string; displayName: string; online: boolean }[] };

/** Host only, twice a second while playing. `value` is where the player is now, `score` the best of the match. */
export type PlayerProgress = {
  playerId: string;
  displayName: string;
  team: number;
  value: number;
  score: number;
  lives: number;
  /** What the client last reported, or "asked" while a round is open. */
  activity: string;
  online: boolean;
  correctCount: number;
  answeredCount: number;
  /** Ids of the questions answered wrong at least once. */
  wrong: string[];
};

export type RoomSummary = {
  id: string;
  gameType: GameType;
  code: string;
  status: RoomStatus;
  classId: string;
  className: string;
  quizId: string;
  quizVersionId: string;
  quizTitle: string;
  questionSet: QuestionSet;
  durationMinutes: number;
  rules: RoomRules;
  /** "SOLO" for games without modes; absent from older backends. */
  mode?: string;
  playerCount: number;
  questionCount: number;
  /** Correct answers / all answers of the room (0..1); null until somebody answered. */
  accuracy: number | null;
  createdAt: string;
  startedAt?: string | null;
  endedAt?: string | null;
};

export type PlayerState = {
  playerId: string;
  displayName: string;
  stars: number;
  coins: number;
  /** The hacking game only: the player's terminal. */
  hack?: HackView;
  streak: number;
  rank: number;
  playerCount: number;
  answeredCount: number;
  correctCount: number;
  /** Games that report progress: best and current value, stage and lives as last reported, and the group (0 without one). */
  score?: number;
  value?: number;
  stage?: number;
  lives?: number;
  team?: number;
};

/** The question DTO is the same one the normal quiz player gets (answer key stripped). */
/** `index` is the 1-based mission number (correct answers + 1, at most `total`). */
export type QuestionPayload = { index: number; total: number; question: Question; round?: RoundData };

export type AnswerResultData = {
  questionId: string;
  correct: boolean;
  /** Answer key of the question as the backend stores it (correctChoiceId, pairs, order, ...); null when the host hides it. */
  correctAnswer?: Record<string, unknown> | null;
  solution?: string | null;
  starsGained?: number;
  me: PlayerState;
  requeueAfter?: number | null;
  round?: RoundData;
};

/** A classmate an attack may go for; `code` is what the player types. */
export type HackTarget = { code: string; displayName: string; coins: number };
/**
 * The hacking game as one player sees it. Every line to type comes from the server: `command` breaks the current
 * layer, a target's `code` attacks, `incoming.block` stops an attack before `incoming.endsAt` (server time).
 */
export type HackView = {
  /** This player's machine: "m07". */
  code: string;
  /** Servers broken so far. */
  servers: number;
  /** Layer of the current server the player stands before, from 0. */
  layer: number;
  layers: string[];
  command: string | null;
  targets: HackTarget[];
  incoming: { code: string; name: string; block: string; endsAt: number } | null;
  immuneUntil: number;
};
/** What a typed line, or somebody else's attack, did. `code` and `name` are the other player's. */
export type HackEvent = {
  kind: "TYPO" | "LAYER" | "VAULT" | "SKIPPED" | "BUSY" | "SENT" | "ALERT" | "BLOCKED" | "ROBBED" | "STOLE" | "FAILED";
  layer?: number;
  gain?: number;
  /** The last minute doubles every gain. */
  rush?: boolean;
  pack?: "SMALL" | "MEDIUM" | "BIG" | "RARE";
  code?: string;
  name?: string;
  amount?: number;
};
/** Host only: one machine on the attack map. */
export type HackMachine = { playerId: string; code: string; displayName: string; coins: number; servers: number; layer: number; online: boolean; alarm: boolean; team: number };
/** Host only: an attack starts (SENT) and is settled (STOLE or BLOCKED). */
export type HackAttack = { from: string; to: string; state: "SENT" | "STOLE" | "BLOCKED"; amount?: number };

export type LeaderEntry = { playerId: string; displayName: string; stars: number; coins: number; total: number; rank: number; team?: number };
/** `me` is the student's own line; the host has none. */
export type LeaderboardData = { top: LeaderEntry[]; me?: { rank: number; total: number }; teams?: { no: number; total: number }[]; /** Host of the hacking game only. */ hack?: HackMachine[] };
export type FeedItem = { at: string; text: string; tone: string };
/**
 * `classSize` = enrolled students of the class (for "28 / 32 MÁY" and "còn chờ N máy").
 * `missing` = class students not in the room yet; only the host receives it (students get []).
 */
export type LobbyData = { players: { playerId: string; displayName: string }[]; count: number; classSize: number; missing: { userId: string; displayName: string }[] };

export type FinalEntry = LeaderEntry & { correctCount: number; answeredCount: number; longestStreak: number; score?: number; team?: number };
export type RoomEndedData = {
  final: FinalEntry[];
  /** Host only. */
  stats?: ClassStats;
  me?: FinalEntry & { weakQuestions: { questionId: string; title: string; /** 0-based position in the room's question list; show `index + 1` */ index: number; wrongCount: number }[] };
};

/** Host only (class.stats, at most once per 2 s). `wrongRate` is a fraction 0..1; `wrongPlayers` counts machines, not attempts. */
export type ClassStats = {
  answeredTotal: number;
  accuracy: number;
  perQuestion: { questionId: string; title: string; wrongRate: number; wrongPlayers: number; answeredPlayers: number }[];
  playersOnline: number;
  playerCount: number;
  /** Mean correctCount, one decimal. */
  avgProgress: number;
  /** Missions in the game. */
  questionTotal: number;
  hackWins: number;
};

/** GET /sources item: one published quiz version the teacher can open a room from. */
export type GameSource = {
  quizVersionId: string;
  quizId: string;
  title: string;
  versionNumber: number;
  publishedAt: string;
  questionCount: number;
  playableCount: number;
  filteredCount: number;
  /** Questions dropped by the room filter, by kind (essay, likert_scale, ...). */
  filteredByKind: Record<string, number>;
  /** Questions a room plays, by kind; absent from older backends. */
  playableByKind?: Record<string, number>;
  /** Only with a classId: enrolled students, and playable questions the class got wrong in earlier ended rooms. */
  classSize?: number | null;
  classWrongCount?: number | null;
  /** Latest ended room of this teacher on the quiz (any version), or null. */
  lastGame?: { roomId: string; gameType: GameType; className: string; endedAt: string } | null;
};

/** POST /rooms body. */
export type CreateRoomBody = {
  gameType: GameType;
  quizVersionId: string;
  classId: string;
  durationMinutes: number;
  questionSet: QuestionSet;
  rules: RoomRules;
};

export type RoomStateData = {
  phase: RoomStatus;
  serverNow: number;
  endsAt?: number | null;
  pausedRemainingMs?: number | null;
  me?: PlayerState | null;
  screen: GameScreen;
  question?: QuestionPayload | null;
  /** An answer.result shape on EXPLAIN. */
  lastResult?: AnswerResultData | null;
  leaderboard?: LeaderboardData | null;
  lobby?: LobbyData | null;
  countdownStartsAt?: number | null;
  settings?: GameSettings;
  teams?: GameTeam[];
  round?: RoundData | null;
  players?: PlayerProgress[];
  clockZero?: number;
  /** Final result when the room is already ENDED. */
  ended?: RoomEndedData | null;
};

export type ServerMessage =
  | { type: "room.state"; seq: number; data: RoomStateData }
  | { type: "room.lobby"; seq: number; data: LobbyData }
  | { type: "room.countdown"; seq: number; data: { startsAt: number; serverNow: number } }
  | { type: "room.phase"; seq: number; data: { phase: RoomStatus; endsAt?: number | null; pausedRemainingMs?: number | null; clockZero?: number } }
  | { type: "room.settings"; seq: number; data: GameSettings }
  | { type: "teams"; seq: number; data: { teams: GameTeam[] } }
  | { type: "players"; seq: number; data: { players: PlayerProgress[] } }
  | { type: "round"; seq: number; data: RoundData }
  /** Passed on from a player of the same group; only the game knows what is in it. */
  | { type: "team"; seq: number; data: { from: string; data: unknown } }
  | { type: "question"; seq: number; data: QuestionPayload }
  | { type: "answer.result"; seq: number; data: AnswerResultData }
  | { type: "hack.event"; seq: number; data: { event: HackEvent; me: PlayerState } }
  | { type: "hack.attack"; seq: number; data: HackAttack }
  | { type: "leaderboard"; seq: number; data: LeaderboardData }
  | { type: "feed"; seq: number; data: { items: FeedItem[] } }
  | { type: "class.stats"; seq: number; data: ClassStats }
  | { type: "room.ended"; seq: number; data: RoomEndedData }
  // Hub-level errors (unknown topic, not allowed) come without seq.
  | { type: "error"; seq?: number; data: { code: string; message: string } };

export type ClientMessage =
  | { type: "answer"; data: { questionId: string; answer: unknown; clientMs: number } }
  /** One line typed in the hacking game's terminal. */
  | { type: "hack.type"; data: { text: string } }
  | { type: "next"; data: Record<string, never> }
  | { type: "round.request"; data: { kind: string } }
  | { type: "progress"; data: { value: number; stage: number; lives: number; activity: string } }
  | { type: "team"; data: unknown }
  | { type: "host.settings"; data: GameSettings }
  | { type: "host.move"; data: { playerId: string; team: number } }
  | { type: "host.time"; data: { minutes: 1 | -1 } }
  | { type: "host.shuffle" | "host.start" | "host.pause" | "host.resume" | "host.end"; data: Record<string, never> };
