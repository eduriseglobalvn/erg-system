// Pictures and colours of each map. The rules never look in here.
import clockArt from "@/features/games/climb/assets/clock/art.json";
import cloudArt from "@/features/games/climb/assets/cloud/art.json";
import desertArt from "@/features/games/climb/assets/desert/art.json";
import factoryArt from "@/features/games/climb/assets/factory/art.json";
import forestArt from "@/features/games/climb/assets/forest/art.json";
import iceArt from "@/features/games/climb/assets/ice/art.json";
import mushroomArt from "@/features/games/climb/assets/mushroom/art.json";
import seabedArt from "@/features/games/climb/assets/seabed/art.json";
import sharedArt from "@/features/games/climb/assets/shared/art.json";
import snowArt from "@/features/games/climb/assets/snow/art.json";
import stormArt from "@/features/games/climb/assets/storm/art.json";
import thunderArt from "@/features/games/climb/assets/thunder/art.json";
import waterfallArt from "@/features/games/climb/assets/waterfall/art.json";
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
  /** Edge and core of the beam as "r,g,b"; `spray` adds flames or drops of these colours. */
  beam: { edge: string; core: string; spray?: number[] };
  /** The map's own "saw": a blade spins on a rail unless the map says otherwise (a bird, a piston). */
  saw?: { spins: boolean; rail: boolean };
};

export const SKINS: Record<MapId, Skin> = {
  snow: { art: { ...sharedArt, ...snowArt }, shadow: 0x2a3766, dust: 0xffffff, wind: { down: 1, side: -1 }, beam: { edge: "255,30,60", core: "255,240,240" } },
  desert: { art: { ...sharedArt, ...desertArt }, shadow: 0x6b3a24, dust: 0xffe2a6, wind: { down: 0.35, side: -4 }, beam: { edge: "255,96,0", core: "255,226,120", spray: [0xffd23f, 0xff8a1f, 0xff4a12] } },
  forest: { art: { ...sharedArt, ...forestArt }, shadow: 0x1f4a2a, dust: 0xeaf7a0, wind: { down: 0.3, side: -1.6 }, beam: { edge: "30,140,255", core: "240,252,255", spray: [0xffffff, 0x9be4ff, 0x4fc3f7] } },
  ice: { art: { ...sharedArt, ...iceArt }, shadow: 0x1c2f6b, dust: 0xd8f4ff, wind: { down: 0.25, side: 0.4 }, beam: { edge: "60,200,255", core: "235,252,255", spray: [0xffffff, 0xa8ecff, 0x59b6f0] } },
  storm: { art: { ...sharedArt, ...stormArt }, shadow: 0x5a2f1c, dust: 0xf6c98a, wind: { down: 0.3, side: -2 }, beam: { edge: "224,150,60", core: "255,236,190", spray: [0xffe2a6, 0xf0b060, 0xd98a3c] } },
  cloud: { art: { ...sharedArt, ...cloudArt }, shadow: 0x4a5a9c, dust: 0xffffff, wind: { down: 0.15, side: 1.2 }, beam: { edge: "255,200,60", core: "255,250,220", spray: [0xffffff, 0xffe680, 0xffc23f] }, saw: { spins: false, rail: false } },
  mushroom: { art: { ...sharedArt, ...mushroomArt }, shadow: 0x1a2a5a, dust: 0x9fffe0, wind: { down: -0.2, side: 0.5 }, beam: { edge: "60,255,200", core: "235,255,245", spray: [0xffffff, 0x9fffe0, 0x4fe0c0] } },
  factory: { art: { ...sharedArt, ...factoryArt }, shadow: 0x1c2440, dust: 0xffe9b0, wind: { down: 0.2, side: 0.3 }, beam: { edge: "170,215,255", core: "255,255,255", spray: [0xffffff, 0xdfeeff, 0xb8d4f5] }, saw: { spins: false, rail: true } },
  waterfall: { art: { ...sharedArt, ...waterfallArt }, shadow: 0x1d4a3a, dust: 0xe8fbff, wind: { down: 0.6, side: -0.3 }, beam: { edge: "70,170,255", core: "235,250,255", spray: [0xffffff, 0xbfeaff, 0x6cc8f5] } },
  seabed: { art: { ...sharedArt, ...seabedArt }, shadow: 0x0c2a4a, dust: 0xc8f2ff, wind: { down: -0.5, side: 0.2 }, beam: { edge: "120,220,255", core: "240,255,255", spray: [0xffffff, 0xc8f2ff, 0x8fdcf5] }, saw: { spins: false, rail: false } },
  thunder: { art: { ...sharedArt, ...thunderArt }, shadow: 0x1a1d3a, dust: 0xbfd0ff, wind: { down: 0.9, side: -2.4 }, beam: { edge: "150,170,255", core: "255,255,235", spray: [0xffffff, 0xfff59a, 0xbfd0ff] } },
  clock: { art: { ...sharedArt, ...clockArt }, shadow: 0x3a2618, dust: 0xffe7c0, wind: { down: 0.15, side: 0.3 }, beam: { edge: "220,220,230", core: "255,255,255", spray: [0xffffff, 0xeeeeee, 0xcfd4dc] } },
};

const URLS = import.meta.glob<string>("../assets/*/*.webp", { eager: true, query: "?url", import: "default" });

/** Address of a picture: the map's own, otherwise the one all maps share. */
export function artUrl(map: MapId, key: string): string {
  const url = URLS[`../assets/${map}/${key}.webp`] ?? URLS[`../assets/shared/${key}.webp`];
  if (!url) throw new Error(`Map ${map} has no picture ${key}`);
  return url;
}
