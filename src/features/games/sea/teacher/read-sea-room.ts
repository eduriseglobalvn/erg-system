// The Hải Chiến Tri Thức room as the server tells it, for the teacher's screens: the same players as the climb, counted in points.
import { readClimbRoom } from "@/features/games/climb/teacher/read-room";
import type { RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import { SEA_MODE } from "@/features/games/sea/ui/sea-copy";
import type { HostCopy, HostRoom } from "@/features/games/teacher/host/host-room";

/** The players of a group are rivals, so only the words change; the server's "lives" of a player are their ships afloat. */
export const SEA_HOST_COPY: HostCopy = {
  unit: "điểm",
  top: "điểm cao nhất",
  now: "Điểm",
  best: "Điểm xếp hạng",
  lives: { label: "Tàu còn nổi" },
  playing: "Đang chiến đấu",
  modes: { SOLO: { name: SEA_MODE.name, group: "" }, ROPE: { name: SEA_MODE.name, group: SEA_MODE.group }, TEAM: { name: SEA_MODE.name, group: SEA_MODE.group } },
};

/** Which level every group is in, by group number. */
export const readLevels = ({ players }: Pick<RoomViewState, "players">): ReadonlyMap<number, number> => new Map((players ?? []).map(({ team, stage }) => [team, stage ?? 1]));

/** On the shared screens pairs are ROPE and bigger groups TEAM; the game itself has one mode. */
export function readSeaRoom(state: RoomViewState, summary: RoomSummary | undefined): HostRoom {
  const { map: _map, ...room } = readClimbRoom(state, summary);
  const size = state.settings?.groupSize || 2;
  return { ...room, mode: size === 2 ? "ROPE" : "TEAM", teamSize: size, copy: SEA_HOST_COPY };
}
