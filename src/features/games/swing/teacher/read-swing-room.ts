// The swing room as the server tells it, for the teacher's screens. Same players as the climb; the cliff has no maps.
import { readClimbRoom } from "@/features/games/climb/teacher/read-room";
import type { HostRoom } from "@/features/games/teacher/host/host-room";
import type { RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";

export type SwingRoom = HostRoom & { leaderMeters: number };

export function readSwingRoom(state: RoomViewState, summary: RoomSummary | undefined): SwingRoom {
  const { map: _map, ...room } = readClimbRoom(state, summary);
  return { ...room, leaderMeters: Math.max(0, ...room.climbers.map(({ best }) => best)) };
}

/** The cliff never ends, so the scale grows with the leader: a tenth of headroom, rounded up to 25 m, never under 50 m. */
export function cliffScale(leaderMeters: number): { top: number; ticks: number[] } {
  const top = Math.max(50, Math.ceil((leaderMeters * 1.1) / 25) * 25);
  const step = top <= 100 ? 10 : 25 * Math.ceil(top / 250);
  return { top, ticks: Array.from({ length: Math.floor(top / step) + 1 }, (_, index) => index * step) };
}
