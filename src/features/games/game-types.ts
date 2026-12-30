import type { Question } from "@/domain/quiz/types";
import type { SeaView } from "@/features/games/sea/engine/sea-view";

// Contract: wayground/HOP_DONG_API.md. Keep names in step with the backend.

export type GameType = "HACK" | "CLIMB" | "SWING" | "TOWN" | "DIG" | "POP" | "SEA";
export type RoomStatus = "LOBBY" | "COUNTDOWN" | "RUNNING" | "PAUSED" | "ENDING" | "ENDED" | "CANCELLED";
export type GameScreen = "LOBBY" | "COUNTDOWN" | "QUESTION" | "EXPLAIN" | "LOOT_PICK" | "LOOT_RESULT" | "HACK_TARGET" | "HACK_GUESS" | "DONE_WAITING" | "PLAYING" | "ENDED";

export type LootKind = "EMPTY" | "BIT" | "BYTE" | "SCRAP" | "SMALL_WALLET" | "DOUBLE" | "TRIPLE" | "HACK_COMMAND";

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

/** DIG: a player's own board, row by row. `cells`: -2 no square, -1 a free square, 9 a mine, 10 a mine that cannot be moved; the numbers are counted from them. `hint`: move the mine of the first square to the second. */
/** What a player knows of their minefield. Per square: -1 not known yet, 0 to 8 mines touching it, 9 a mine found. Row 0 is the far side, with the chest. */
export type DigData = { level: number; cols: number; rows: number; cells: number[]; at: number; campEvery: number; scans: number; used: number; blasts: number; blast: number; done: boolean; place: number; gained: number; score: number };
/** Where one player of the room stands, and on which field. */
export type DigRunner = { playerId: string; displayName: string; level: number; at: number };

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
  /** The level a player is in, in games that have levels. */
  stage?: number;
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
  /** Every quiz the room mixes; absent from older backends. */
  quizIds?: string[];
  /** Their titles, in the same order. */
  quizTitles?: string[];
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
  /** The word others must guess to take coins from this player. */
  password?: string | null;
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

export type LootSlotData = { kind: LootKind; coins: number };
/** The victim's password hidden among other words; the server chooses the victim. */
export type HackGuessData = { targetId: string; targetName: string; coins: number; options: string[] };
/** Whom a hack command may hit, richest first; the player picks one. */
export type HackTargetChoice = { playerId: string; displayName: string; coins: number };
/** A hack command brings `hackGuess` when there is one possible victim, `hackTargets` when the player must pick. */
export type LootResultData = { pickedSlot: number; slots: LootSlotData[]; me: PlayerState; hackGuess?: HackGuessData; hackTargets?: HackTargetChoice[] };
export type HackResultData = { correct: boolean; amount: number; targetId: string; targetName: string; me: PlayerState };

export type LeaderEntry = { playerId: string; displayName: string; stars: number; coins: number; total: number; rank: number; team?: number };
/** `me` is the student's own line; the host has none. */
export type LeaderboardData = { top: LeaderEntry[]; me?: { rank: number; total: number }; teams?: { no: number; total: number }[] };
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
  /** The first of quizVersionIds: all an older backend reads. */
  quizVersionId: string;
  quizVersionIds: string[];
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
  /** Phố Tri Thức: the player's table as the server keeps it; read by town-table.ts. */
  town?: unknown;
  /** An answer.result shape on EXPLAIN. */
  lastResult?: AnswerResultData | null;
  leaderboard?: LeaderboardData | null;
  lobby?: LobbyData | null;
  /** Rebuilds the box screens on reconnect: a result once a box was opened, `{ slots }` while the offer is pending. */
  loot?: LootResultData | { slots: number } | null;
  hackTargets?: HackTargetChoice[] | null;
  hackGuess?: HackGuessData | null;
  hackResult?: HackResultData | null;
  /** Words a player may choose as password. */
  passwords?: string[] | null;
  countdownStartsAt?: number | null;
  settings?: GameSettings;
  teams?: GameTeam[];
  round?: RoundData | null;
  players?: PlayerProgress[];
  clockZero?: number;
  /** Hải Chiến Tri Thức: the player's group as the server lets them see it. */
  sea?: SeaView | null;
  /** Final result when the room is already ENDED. */
  ended?: RoomEndedData | null;
};

/** What the server says about a player's answer to the table's question of Phố Tri Thức. */
export type TownAnswered = { questionId: string; correct: boolean; correctAnswer?: Record<string, unknown> | null; solution?: string | null };

export type ServerMessage =
  | { type: "room.state"; seq: number; data: RoomStateData }
  | { type: "room.lobby"; seq: number; data: LobbyData }
  | { type: "room.countdown"; seq: number; data: { startsAt: number; serverNow: number } }
  | { type: "room.phase"; seq: number; data: { phase: RoomStatus; endsAt?: number | null; pausedRemainingMs?: number | null; clockZero?: number } }
  | { type: "room.settings"; seq: number; data: GameSettings }
  | { type: "teams"; seq: number; data: { teams: GameTeam[] } }
  | { type: "players"; seq: number; data: { players: PlayerProgress[] } }
  | { type: "round"; seq: number; data: RoundData }
  | { type: "dig"; seq: number; data: DigData }
  | { type: "dig.crowd"; seq: number; data: { crowd: DigRunner[] } }
  | { type: "sea"; seq: number; data: SeaView }
  /** Passed on from a player of the same group; only the game knows what is in it. */
  | { type: "team"; seq: number; data: { from: string; data: unknown } }
  | { type: "question"; seq: number; data: QuestionPayload }
  | { type: "answer.result"; seq: number; data: AnswerResultData }
  | { type: "loot.offer"; seq: number; data: { slots: number } }
  | { type: "loot.result"; seq: number; data: LootResultData }
  | { type: "hack.aimed"; seq: number; data: HackGuessData }
  | { type: "hack.result"; seq: number; data: HackResultData }
  | { type: "hacked"; seq: number; data: { by: string; amount: number; me: PlayerState } }
  | { type: "hack.warned"; seq: number; data: { by: string } }
  | { type: "leaderboard"; seq: number; data: LeaderboardData }
  | { type: "feed"; seq: number; data: { items: FeedItem[] } }
  | { type: "class.stats"; seq: number; data: ClassStats }
  | { type: "room.ended"; seq: number; data: RoomEndedData }
  | { type: "town"; seq: number; data: unknown }
  | { type: "town.answered"; seq: number; data: TownAnswered }
  // Hub-level errors (unknown topic, not allowed) come without seq.
  | { type: "error"; seq?: number; data: { code: string; message: string } };

export type ClientMessage =
  | { type: "answer"; data: { questionId: string; answer: unknown; clientMs: number } }
  | { type: "loot.pick"; data: { slot: number } }
  | { type: "password"; data: { word: string } }
  | { type: "hack.aim"; data: { playerId: string } }
  | { type: "hack.guess"; data: { option: number } }
  | { type: "next"; data: Record<string, never> }
  | { type: "round.request"; data: { kind: string } }
  | { type: "progress"; data: { value: number; stage: number; lives: number; activity: string } }
  | { type: "sea.fire"; data: { target: string; cell: number; big?: boolean } }
  | { type: "sea.radar"; data: { target: string; cell: number } }
  | { type: "sea.place"; data: { ships: { cell: number; across: boolean }[]; ready: boolean } }
  | { type: "sea.pet"; data: { look: string } }
  | { type: "team"; data: unknown }
  | { type: "dig.step"; data: { to: number } }
  | { type: "dig.next" | "dig.scan"; data: Record<string, never> }
  /** Đại Chiến Bóng Nước: one step to a square, a water balloon under the player, the PET to be drawn as, the whole table again. */
  | { type: "pop.move"; data: { x: number; y: number } }
  | { type: "pop.pet"; data: { look: string } }
  | { type: "pop.drop" | "pop.sync"; data: Record<string, never> }
  | { type: "town.roll" | "town.reroll" | "town.shield" | "town.bail"; data: Record<string, never> }
  | { type: "town.card"; data: { card: string; to: string } }
  | { type: "town.sell"; data: { tile: number } }
  | { type: "town.offer"; data: { to: string; give: number[]; want: number[]; cash: number } }
  | { type: "town.reply"; data: { id: number; yes: boolean } }
  | { type: "town.go"; data: { nudge: number } }
  | { type: "town.fly"; data: { tile: number } }
  | { type: "town.deal"; data: { level: number } }
  | { type: "town.answer"; data: { answer: unknown } }
  | { type: "town.bid"; data: { amount: number } }
  | { type: "town.pet"; data: { species: string; stage: number } }
  /** Of these a player sends only `host.start`, in a teacher's trial match. */
  | { type: "host.settings"; data: GameSettings }
  | { type: "host.move"; data: { playerId: string; team: number } }
  | { type: "host.time"; data: { minutes: 1 | -1 } }
  | { type: "host.shuffle" | "host.start" | "host.pause" | "host.resume" | "host.end"; data: Record<string, never> };
