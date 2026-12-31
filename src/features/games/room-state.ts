import { gameErrorText } from "@/features/games/room-error-text";
import { normalizeBackendQuestion } from "@/domain/quiz/question-normalizers";
import type {
  AnswerResultData,
  ClassStats,
  FinalEntry,
  GameScreen,
  GameSettings,
  GameTeam,
  LeaderboardData,
  LobbyData,
  HackGuessData,
  HackTargetChoice,
  HackResultData,
  LootResultData,
  PlayerProgress,
  PlayerState,
  QuestionPayload,
  RoomEndedData,
  RoomStatus,
  DigData,
  DigRunner,
  RoundData,
  ServerMessage,
  TownAnswered,
} from "@/features/games/game-types";
import type { SeaView } from "@/features/games/sea/engine/sea-view";

export type ConnectionStatus = "idle" | "connecting" | "open" | "reconnecting" | "failed";
export type QuestionMark = "ok" | "wrong";

export type RoomViewState = {
  connection: ConnectionStatus;
  /** 1-based reconnect attempt shown on the "mất kết nối" screen. */
  attempt: number;
  lastSeq: number;
  phase: RoomStatus | null;
  screen: GameScreen | null;
  /** serverNow - Date.now() at the last sync; add to Date.now() to read the server clock. */
  clockOffsetMs: number;
  endsAt: number | null;
  pausedRemainingMs: number | null;
  countdownStartsAt: number | null;
  me: PlayerState | null;
  /** The way the normal quiz player reads it; the right answers are filled in once `answerResult` carries them. */
  question: QuestionPayload | null;
  /** The same question as it came, to fill the right answers in. */
  rawQuestion: unknown;
  answerResult: AnswerResultData | null;
  lootResult: LootResultData | null;
  hackTargets: HackTargetChoice[] | null;
  hackGuess: HackGuessData | null;
  hackResult: HackResultData | null;
  passwords: string[];
  /** Somebody just took coins from this player, or tried and guessed wrong (`amount` 0); `seq` tells one notice from the next. */
  hacked: { by: string; amount: number; seq: number } | null;
  lobby: LobbyData | null;
  leaderboard: LeaderboardData | null;
  feed: { at: string; text: string; tone: string }[];
  /** Host only: class.stats. */
  stats: ClassStats | null;
  marks: Record<number, QuestionMark>;
  settings: GameSettings | null;
  teams: GameTeam[];
  round: RoundData | null;
  /** DIG: the player's board. */
  dig: DigData | null;
  /** Where everybody of the room stands in the DIG game. */
  digCrowd: DigRunner[];
  /** Hải Chiến Tri Thức: the player's group; null in every other game. */
  sea: SeaView | null;
  /** Host only. */
  players: PlayerProgress[];
  /** Phố Tri Thức: the table as it came and when (this computer's clock), and the word on my last answer. */
  town: { view: unknown; at: number } | null;
  townAnswered: TownAnswered | null;
  /** Server time at which the shared game clock stood at zero; pauses move it on. */
  clockZero: number;
  ended: RoomEndedData | null;
  error: { code: string; message: string } | null;
  /** Wall-clock ms of the moment the connection dropped (for "rớt mạng lúc"). */
  droppedAtMs: number | null;
};

export const initialRoomViewState: RoomViewState = {
  connection: "idle",
  attempt: 0,
  lastSeq: 0,
  phase: null,
  screen: null,
  clockOffsetMs: 0,
  endsAt: null,
  pausedRemainingMs: null,
  countdownStartsAt: null,
  me: null,
  question: null,
  rawQuestion: null,
  answerResult: null,
  lootResult: null,
  hackTargets: null,
  hackGuess: null,
  hackResult: null,
  passwords: [],
  hacked: null,
  lobby: null,
  leaderboard: null,
  feed: [],
  stats: null,
  marks: {},
  settings: null,
  teams: [],
  round: null,
  dig: null,
  digCrowd: [],
  sea: null,
  players: [],
  town: null,
  townAnswered: null,
  clockZero: 0,
  ended: null,
  error: null,
  droppedAtMs: null,
};

const FEED_LIMIT = 6;

/** The question as the quiz components show it: the same reading as in the normal player, with the answer key once it is known. */
function readQuestion(raw: unknown, payload: QuestionPayload, answerKey?: Record<string, unknown> | null): QuestionPayload {
  const { id } = payload.question;
  const question = normalizeBackendQuestion(raw, 0, answerKey ? { [id]: answerKey } : {}, answerKey ? "client-first" : "server-authoritative");
  return question ? { ...payload, question } : payload;
}

/** Pure: server message -> next view state. Messages at or below `lastSeq` are replays after a resume and are ignored; frames without seq (socket errors) always apply. */
export function applyServerMessage(state: RoomViewState, message: ServerMessage, nowMs: number): RoomViewState {
  if (message.seq !== undefined && message.seq <= state.lastSeq && message.type !== "room.state") return state;
  const next: RoomViewState = { ...state, lastSeq: Math.max(state.lastSeq, message.seq ?? 0) };

  switch (message.type) {
    case "room.state": {
      const { data } = message;
      const result = data.lastResult ?? null;
      return {
        ...next,
        phase: data.phase,
        screen: data.screen,
        clockOffsetMs: data.serverNow - nowMs,
        endsAt: data.endsAt ?? null,
        pausedRemainingMs: data.pausedRemainingMs ?? null,
        me: data.me ?? state.me,
        question: data.question ? readQuestion(data.question.question, data.question, result?.correctAnswer) : null,
        rawQuestion: data.question?.question ?? null,
        answerResult: result,
        lootResult: data.loot && "pickedSlot" in data.loot ? data.loot : null,
        hackTargets: data.hackTargets ?? null,
        hackGuess: data.hackGuess ?? null,
        hackResult: data.hackResult ?? null,
        passwords: data.passwords ?? state.passwords,
        countdownStartsAt: data.countdownStartsAt ?? state.countdownStartsAt,
        ended: data.ended ?? state.ended,
        lobby: data.lobby ?? state.lobby,
        leaderboard: data.leaderboard ?? state.leaderboard,
        settings: data.settings ?? state.settings,
        teams: data.teams ?? state.teams,
        round: data.round ?? null,
        sea: data.sea ?? null,
        players: data.players ?? state.players,
        town: data.town ? { view: data.town, at: nowMs } : state.town,
        clockZero: data.clockZero ?? state.clockZero,
        stats: data.ended?.stats ?? state.stats,
        error: null, // in the room again: an older refusal no longer holds
      };
    }
    case "room.lobby":
      return { ...next, lobby: message.data };
    case "room.countdown":
      return { ...next, screen: "COUNTDOWN", clockOffsetMs: message.data.serverNow - nowMs, countdownStartsAt: message.data.startsAt };
    case "room.phase": {
      const { phase, endsAt, pausedRemainingMs, clockZero } = message.data;
      return { ...next, phase, endsAt: endsAt ?? state.endsAt, pausedRemainingMs: pausedRemainingMs ?? null, clockZero: clockZero ?? state.clockZero };
    }
    case "room.settings":
      return { ...next, settings: message.data };
    case "teams":
      return { ...next, teams: message.data.teams };
    case "players":
      return { ...next, players: message.data.players };
    case "sea":
      return { ...next, sea: message.data };
    case "round":
      return { ...next, screen: "PLAYING", round: message.data, question: null, answerResult: null };
    case "question":
      return { ...next, screen: "QUESTION", question: readQuestion(message.data.question, message.data), rawQuestion: message.data.question, round: message.data.round ?? null, answerResult: null, lootResult: null, hackTargets: null, hackGuess: null, hackResult: null };
    case "answer.result": {
      const { data } = message;
      const index = state.question?.index;
      return {
        ...next,
        me: data.me,
        answerResult: data,
        question: state.question && data.correctAnswer ? readQuestion(state.rawQuestion, state.question, data.correctAnswer) : state.question,
        round: data.round ?? state.round,
        // A right answer of the hacking game goes on to the boxes (loot.offer); every other answer shows its result.
        screen: data.correct && state.screen === "QUESTION" && !state.round ? state.screen : "EXPLAIN",
        marks: index === undefined ? state.marks : { ...state.marks, [index]: data.correct ? "ok" : "wrong" },
      };
    }
    case "loot.offer":
      return { ...next, screen: "LOOT_PICK" };
    case "loot.result": {
      const hackGuess = message.data.hackGuess ?? null;
      const hackTargets = message.data.hackTargets ?? null;
      const screen = hackTargets ? "HACK_TARGET" : hackGuess ? "HACK_GUESS" : "LOOT_RESULT";
      return { ...next, screen, lootResult: message.data, hackTargets, hackGuess, hackResult: null, me: message.data.me };
    }
    case "hack.aimed": {
      return { ...next, screen: "HACK_GUESS", hackTargets: null, hackGuess: message.data };
    }
    case "hack.result":
      return { ...next, screen: "LOOT_RESULT", hackResult: message.data, me: message.data.me };
    case "hacked":
      return { ...next, me: message.data.me, hacked: { by: message.data.by, amount: message.data.amount, seq: message.seq } };
    case "dig":
      return { ...next, dig: message.data };
    case "dig.crowd":
      return { ...next, digCrowd: message.data.crowd };
    case "town":
      return { ...next, town: { view: message.data, at: nowMs } };
    case "town.answered":
      return { ...next, townAnswered: message.data };
    case "hack.warned":
      return { ...next, hacked: { by: message.data.by, amount: 0, seq: message.seq } };
    case "leaderboard":
      return { ...next, leaderboard: message.data };
    case "feed":
      return { ...next, feed: [...message.data.items.slice().reverse(), ...state.feed].slice(0, FEED_LIMIT) };
    case "class.stats":
      return { ...next, stats: message.data };
    case "room.ended":
      // A room cancelled in the lobby ends too, but stays cancelled.
      return { ...next, phase: state.phase === "CANCELLED" ? "CANCELLED" : "ENDED", screen: "ENDED", ended: message.data, stats: message.data.stats ?? state.stats };
    case "error":
      return { ...next, error: { ...message.data, message: gameErrorText(message.data) } };
    default:
      return next;
  }
}

/** Every screen the hacking game's student client can show. QUESTION also shows the result of a wrong answer, until the student moves on. */
export type HackScreenId =
  | "JOIN"
  | "LOBBY"
  | "COUNTDOWN"
  | "QUESTION"
  | "LOOT"
  | "LOOT_RESULT"
  | "HACK_TARGET"
  | "HACK_GUESS"
  | "RECONNECT"
  | "TIME_UP"
  | "RESULT"
  | "WAITING"
  | "LOADING";

/** Which screen the room is on. Reconnect overrides everything except a finished game. */
export function selectHackScreen(state: RoomViewState): HackScreenId {
  if (state.phase === "ENDED" || state.screen === "ENDED") return state.ended ? "RESULT" : "TIME_UP";
  if (state.connection === "reconnecting" || state.connection === "failed") return "RECONNECT";
  if (state.phase === "ENDING") return "TIME_UP";
  switch (state.screen) {
    case "LOBBY":
      return "LOBBY";
    case "COUNTDOWN":
      return "COUNTDOWN";
    case "QUESTION":
    case "EXPLAIN":
      return state.question ? "QUESTION" : "LOADING";
    case "LOOT_PICK":
      return "LOOT";
    case "LOOT_RESULT":
      return state.lootResult ? "LOOT_RESULT" : "LOADING";
    case "HACK_TARGET":
      return state.hackTargets ? "HACK_TARGET" : "LOADING";
    case "HACK_GUESS":
      return state.hackGuess ? "HACK_GUESS" : "LOADING";
    case "DONE_WAITING":
      return "WAITING";
    default:
      return "LOADING";
  }
}

export type HostScreenId = "LOADING" | "LOBBY" | "LIVE" | "ENDED" | "CANCELLED";

/** Which teacher view the room is on, from the phase alone (the host has no player screen: `me` is null). */
export function selectHostScreen(state: RoomViewState): HostScreenId {
  switch (state.phase) {
    case "LOBBY":
      return "LOBBY";
    case "COUNTDOWN":
    case "RUNNING":
    case "PAUSED":
    case "ENDING":
      return "LIVE";
    case "ENDED":
      return "ENDED";
    case "CANCELLED":
      return "CANCELLED";
    default:
      return "LOADING";
  }
}

export function finalMe(state: RoomViewState): FinalEntry | null {
  return state.ended?.me ?? null;
}

/** ms left on the shared clock (paused rooms report the frozen value). */
export function remainingMs(state: RoomViewState, nowMs: number): number {
  if (state.phase === "PAUSED" && state.pausedRemainingMs !== null) return Math.max(0, state.pausedRemainingMs);
  if (state.endsAt === null) return 0;
  return Math.max(0, state.endsAt - (nowMs + state.clockOffsetMs));
}
