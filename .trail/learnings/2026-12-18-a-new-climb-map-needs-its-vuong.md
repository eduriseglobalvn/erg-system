---
id: l-9c41a7e2
date: 2026-12-18
author: vuong
tags: [games, climb, maps]
---

# A new climb map needs its name on the server too

The server refuses a first map it does not know ("Unknown value of map"): the allowed names are in
`erg-spring` `src/main/resources/games/CLIMB.json` (`options.map`). A new map on the web side
(`MapId`, `CLIMB_MAPS`, `SKINS`, `MAP_NAMES`, `assets/<map>/`) needs that one line too, and the
server has to deploy first. The stage order (`ORDER` in `map-names.ts`) is web-only.

A map's own rule goes on the map (`slippery`) or on a new hazard kind that is a pure function of
the clock (`icicle`), never in the scene.
