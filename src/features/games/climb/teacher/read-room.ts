// The room as the server tells it, turned into what the teacher's screens show.
import { firstMap, levelOf } from "@/features/games/climb/student/climb-run";
import { MODES, type ClimbMode, type ClimberStatus, type RoomClimber } from "@/features/games/teacher/host/host-room";
import type { ClimbRoom } from "@/features/games/climb/teacher/climb-room";
import type { PlayerProgress, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";

const DEFAULT_TEAM_SIZE = 4;

function statusOf({ online, activity }: PlayerProgress): ClimberStatus {
  if (!online) return "offline";
  return activity === "asked" || activity === "hanging" || activity === "idle" ? activity : "climbing";
}

function waitingClimbers({ lobby, teams }: RoomViewState): RoomClimber[] {
  const groups = new Map(teams.flatMap(({ no, members }) => members.map(({ playerId }) => [playerId, no] as const)));
  return (lobby?.players ?? []).map(({ playerId, displayName }) => ({ id: playerId, name: displayName, group: groups.get(playerId) ?? 0, height: 0, best: 0, hearts: 3, correct: 0, answered: 0, status: "climbing", wrong: [] }));
}

export function readClimbRoom(state: RoomViewState, summary: RoomSummary | undefined): ClimbRoom {
  const { settings, stats, ended, phase } = state;
  const perQuestion = stats?.perQuestion ?? [];
  const titles = new Map(perQuestion.map(({ questionId, title }) => [questionId, title]));
  // The last counts may have come after the last look at the players.
  const final = new Map(ended?.final.map((entry) => [entry.playerId, entry]));
  const playing: RoomClimber[] = state.players.map((player) => {
    const last = final.get(player.playerId);
    return {
      id: player.playerId,
      name: player.displayName,
      group: player.team,
      height: player.value,
      best: last?.score ?? player.score,
      hearts: player.lives,
      correct: last?.correctCount ?? player.correctCount,
      answered: last?.answeredCount ?? player.answeredCount,
      status: statusOf(player),
      wrong: player.wrong.flatMap((id) => titles.get(id) ?? []),
    };
  });
  return {
    phase: phase ?? "LOBBY",
    code: summary?.code ?? "",
    quizTitle: summary?.quizTitle ?? "",
    className: summary?.className ?? "",
    classSize: state.lobby?.classSize ?? 0,
    questionCount: summary?.questionCount ?? 0,
    missing: state.lobby?.missing.map(({ displayName }) => displayName) ?? [],
    mode: settings && settings.mode in MODES ? (settings.mode as ClimbMode) : "SOLO",
    teamSize: settings?.mode === "TEAM" ? settings.groupSize : DEFAULT_TEAM_SIZE,
    map: firstMap(settings),
    level: levelOf(settings),
    minutes: settings?.minutes ?? summary?.durationMinutes ?? 0,
    climbers: phase === "LOBBY" || playing.length === 0 ? waitingClimbers(state) : playing,
    worst: perQuestion.filter(({ wrongPlayers }) => wrongPlayers > 0).map(({ questionId, title, wrongPlayers }) => ({ id: questionId, title, players: wrongPlayers })),
  };
}
