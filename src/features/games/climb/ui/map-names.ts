import type { MapId } from "@/features/games/climb/engine/climb-level";

export const MAP_NAMES: Record<MapId, string> = { snow: "Núi tuyết", desert: "Sa mạc", forest: "Rừng", ice: "Hang băng", storm: "Bão cát", cloud: "Đảo mây", mushroom: "Rừng nấm", factory: "Nhà máy", waterfall: "Thác nước", sea: "Đáy biển", thunder: "Giông bão", clock: "Tháp đồng hồ", web: "Hang nhện", swamp: "Đầm lầy", pyramid: "Kim tự tháp", castle: "Lâu đài ma", volcano: "Núi lửa", dark: "Hang tối" };
const ORDER: readonly MapId[] = ["snow", "desert", "forest", "ice", "storm", "cloud", "waterfall", "mushroom", "factory", "sea", "clock", "web", "swamp", "thunder", "pyramid", "castle", "dark", "volcano"];

/** Every map is one stage of this height; the summit leads to the next stage and the meters add up. */
export const STAGE_METERS = 100;

/** Map of stage 0, 1, 2... of a match that opens on `first`. */
export function stageMap(first: MapId, stage: number): MapId {
  return ORDER[(ORDER.indexOf(first) + stage) % ORDER.length];
}
