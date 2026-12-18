// A climbing room is the shared teacher room plus the map the climb starts on.
import type { MapId } from "@/features/games/climb/engine/climb-level";
import type { HostRoom } from "@/features/games/teacher/host/host-room";

export type ClimbRoom = HostRoom & { map: MapId };
