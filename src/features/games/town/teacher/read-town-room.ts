// The Phố Tri Thức room as the server tells it, for the teacher's screens: the same players as the climb, counted in money.
import { readClimbRoom } from "@/features/games/climb/teacher/read-room";
import type { RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import type { HostCopy, HostRoom } from "@/features/games/teacher/host/host-room";
import { TOWN_MODES } from "@/features/games/town/ui/town-copy";

/** A "team" of the room is a table: its players share a board and are rivals, so only the word changes. */
export const TOWN_HOST_COPY: HostCopy = {
  unit: "xu",
  top: "giàu nhất",
  now: "Tài sản",
  best: "Điểm xếp hạng",
  lives: { label: "Ô đất" },
  playing: "Đang chơi",
  modes: { SOLO: { name: TOWN_MODES.SOLO.name, group: "" }, TEAM: { name: TOWN_MODES.TEAM.name, group: "Bàn" } },
};

export function readTownRoom(state: RoomViewState, summary: RoomSummary | undefined): HostRoom {
  const { map: _map, ...room } = readClimbRoom(state, summary);
  // A room has no pairs in this game; a setting this build does not know plays alone.
  return { ...room, mode: room.mode === "TEAM" ? "TEAM" : "SOLO", copy: TOWN_HOST_COPY };
}

/** Top of the money chart: a tenth of headroom over the richest, rounded up to 500 xu, never under 1000. */
export const chartTop = (richest: number) => Math.max(1000, Math.ceil((richest * 1.1) / 500) * 500);
