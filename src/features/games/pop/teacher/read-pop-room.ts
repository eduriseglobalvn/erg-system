// The Đại Chiến Bóng Nước room as the server tells it, for the teacher's screens: the same players as the climb, counted in points.
import { readClimbRoom } from "@/features/games/climb/teacher/read-room";
import type { RoomSummary } from "@/features/games/game-types";
import { POP_MODE } from "@/features/games/pop/ui/pop-copy";
import type { RoomViewState } from "@/features/games/room-state";
import type { HostCopy, HostRoom } from "@/features/games/teacher/host/host-room";

/** A "team" of the room is a table: its players share a maze and are rivals, so only the word changes. */
export const POP_HOST_COPY: HostCopy = {
  unit: "điểm",
  top: "nhiều điểm nhất",
  now: "Hiệp này",
  best: "Tổng điểm",
  lives: { label: "Nhốt được" },
  playing: "Đang chơi",
  modes: { TEAM: { name: POP_MODE.name, group: POP_MODE.group } },
};

export function readPopRoom(state: RoomViewState, summary: RoomSummary | undefined): HostRoom {
  const { map: _map, ...room } = readClimbRoom(state, summary);
  // The game has one way to play; a room that says otherwise (an older server) is still shown as tables.
  return { ...room, mode: "TEAM", copy: POP_HOST_COPY };
}
