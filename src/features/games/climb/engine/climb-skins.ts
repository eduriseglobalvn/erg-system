// Pictures and colours of each map. The rules never look in here.
import desertArt from "@/features/games/climb/assets/desert/art.json";
import sharedArt from "@/features/games/climb/assets/shared/art.json";
import snowArt from "@/features/games/climb/assets/snow/art.json";
import type { MapId } from "@/features/games/climb/engine/climb-level";

/** Size of a picture and the point in it that stands on the spot, in pixels of the picture. */
export type ArtBox = { w: number; h: number; ox: number; oy: number };

type Skin = {
  art: Record<string, ArtBox>;
  shadow: number;
  /** What the feet kick up and what drifts through the air. */
  dust: number;
  /** Pixels per second of the drifting dust. */
  wind: { down: number; side: number };
  /** Edge and core of the beam as "r,g,b"; `flames` adds fire to it. */
  beam: { edge: string; core: string; flames: boolean };
};

export const SKINS: Record<MapId, Skin> = {
  snow: { art: { ...sharedArt, ...snowArt }, shadow: 0x2a3766, dust: 0xffffff, wind: { down: 1, side: -1 }, beam: { edge: "255,30,60", core: "255,240,240", flames: false } },
  desert: { art: { ...sharedArt, ...desertArt }, shadow: 0x6b3a24, dust: 0xffe2a6, wind: { down: 0.35, side: -4 }, beam: { edge: "255,96,0", core: "255,226,120", flames: true } },
};

const URLS = import.meta.glob<string>("../assets/*/*.webp", { eager: true, query: "?url", import: "default" });

/** Address of a picture: the map's own, otherwise the one all maps share. */
export function artUrl(map: MapId, key: string): string {
  const url = URLS[`../assets/${map}/${key}.webp`] ?? URLS[`../assets/shared/${key}.webp`];
  if (!url) throw new Error(`Map ${map} has no picture ${key}`);
  return url;
}
