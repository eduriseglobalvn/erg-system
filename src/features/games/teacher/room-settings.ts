import { questionKindLabel } from "@/components/quiz/player-web-frame";
import { normalizeQuestionKind } from "@/domain/quiz/quiz-value-normalizers";
import type { CreateRoomBody, GameSource, GameType, QuestionSet, RoomRules } from "@/features/games/game-types";

export const DURATION_MIN = 5;
export const DURATION_MAX = 30;
/** The server's limit of quizzes in one room. */
export const MAX_LESSONS = 20;

export type RoomSettings = {
  classId: string;
  durationMinutes: number;
  questionSet: QuestionSet;
  showLeaderboard: boolean;
  showSolution: boolean;
  allowLateJoin: boolean;
  questionOrder: RoomRules["questionOrder"];
};

export const DEFAULT_SETTINGS: RoomSettings = {
  classId: "",
  durationMinutes: 10,
  questionSet: "ALL",
  showLeaderboard: true,
  showSolution: true,
  allowLateJoin: true,
  questionOrder: "RANDOM",
};

export const clampDuration = (minutes: number) => Math.min(DURATION_MAX, Math.max(DURATION_MIN, Math.round(minutes) || DURATION_MIN));

/** Several versions of one quiz may be published: the newest is the one a room plays. Lessons come out by title. */
export function latestSources(sources: GameSource[]): GameSource[] {
  const byQuiz = new Map<string, GameSource>();
  for (const source of sources) {
    if (source.versionNumber > (byQuiz.get(source.quizId)?.versionNumber ?? -Infinity)) byQuiz.set(source.quizId, source);
  }
  return [...byQuiz.values()].sort((a, b) => a.title.localeCompare(b.title, "vi", { numeric: true }));
}

/** Lessons in curriculum order ("Chủ đề 2" before "Chủ đề 10"); the ones without a known topic keep their order at the end. */
export function sortByTopic(lessons: GameSource[], topics: ReadonlyMap<string, string>): GameSource[] {
  return [...lessons].sort((a, b) => {
    const [first, second] = [topics.get(a.quizId), topics.get(b.quizId)];
    if (first && second) return first.localeCompare(second, "vi", { numeric: true });
    return Number(Boolean(second)) - Number(Boolean(first));
  });
}

/** The picked lessons as the settings screen shows them: one title and the counts added up. */
export function combineSources(sources: GameSource[]): GameSource | undefined {
  const [first, ...rest] = sources;
  if (!first || !rest.length) return first;
  const byKind = (read: (source: GameSource) => Record<string, number> | undefined) => {
    const total: Record<string, number> = {};
    for (const source of sources) {
      for (const [kind, count] of Object.entries(read(source) ?? {})) total[kind] = (total[kind] ?? 0) + count;
    }
    return total;
  };
  const sum = (read: (source: GameSource) => number) => sources.reduce((total, source) => total + read(source), 0);
  return {
    ...first,
    title: `${first.title} (+${rest.length} bài)`,
    questionCount: sum((s) => s.questionCount),
    playableCount: sum((s) => s.playableCount),
    filteredCount: sum((s) => s.filteredCount),
    classWrongCount: sum((s) => s.classWrongCount ?? 0),
    playableByKind: byKind((s) => s.playableByKind),
    filteredByKind: byKind((s) => s.filteredByKind),
  };
}

/** Questions per kind, most first, with the names students and teachers know from the homework player. */
export function kindCounts(byKind: Record<string, number> | undefined): { label: string; count: number }[] {
  return Object.entries(byKind ?? {})
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([kind, count]) => {
      const known = normalizeQuestionKind(kind);
      return { label: known ? questionKindLabel(known) : kind, count };
    });
}

/** The first problem that blocks "Tạo phòng", as a sentence for the teacher; null when the settings are valid. */
export function validateSettings(settings: RoomSettings, source: GameSource | undefined): string | null {
  if (!source) return "Chọn bài tập để chơi.";
  if (!settings.classId) return "Chọn lớp chơi.";
  if (settings.questionSet === "CLASS_WRONG" && !source.classWrongCount) return "Lớp này chưa có câu hay sai trong bài này.";
  if (source.playableCount <= 0) return "Bài này không có câu nào chơi được trong trò chơi.";
  if (!Number.isInteger(settings.durationMinutes) || settings.durationMinutes < DURATION_MIN || settings.durationMinutes > DURATION_MAX) {
    return `Thời lượng từ ${DURATION_MIN} đến ${DURATION_MAX} phút.`;
  }
  return null;
}

/** Attacks between students are the hacking game's own; no other game has them. emergencyPatch is not used. */
export function buildCreateRoomBody(settings: RoomSettings, sources: GameSource[], gameType: GameType): CreateRoomBody {
  const quizVersionIds = sources.map((source) => source.quizVersionId);
  return {
    gameType,
    quizVersionId: quizVersionIds[0] ?? "",
    quizVersionIds,
    classId: settings.classId,
    durationMinutes: settings.durationMinutes,
    questionSet: settings.questionSet,
    rules: {
      allowHack: gameType === "HACK",
      emergencyPatch: false,
      showLeaderboard: settings.showLeaderboard,
      showSolution: settings.showSolution,
      allowLateJoin: settings.allowLateJoin,
      questionOrder: settings.questionOrder,
    },
  };
}
