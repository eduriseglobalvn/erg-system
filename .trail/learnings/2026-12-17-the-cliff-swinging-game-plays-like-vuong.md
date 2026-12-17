---
title: "The cliff swinging game plays like the reference video, with our own orangutan and the rules of the climbing game"
author: Vuong
date: 2026-12-17
branch: claude/climb-video-game-f65136
cost: { minutes: 22, tokens: 143657 }
id: l-05bdf0d3
scope: repo
status: active
src: agent
---

## Decided
The owner asked for a climbing game that looks and plays like a reference video, with the learning rules of the existing climbing game: seen from behind, each mouse button is one hand, hold to grip, letting go of both means falling, almost nothing on screen. Approved on 17 December 2026.
The climber is an orangutan we modelled ourselves, not a man. The owner changed this after approving, out of worry about the copyright of the original game. Map, name and sounds are our own for the same reason.
Only the rules come from the older climbing game: three questions a round, three hearts, rescue of a deep fall, double jump. A question freezes the game, and it stays frozen until the player holds a button again, so nobody falls because of a question.
Where a hand can grip is read from the rendered cliff itself, not drawn a second time. At the edge between safe rock and wet moss the safe rock wins, and a hand slightly beside a thin chain still holds: an exact test made hands slip off holds that looked safe.
Letting go and jumping in the same moment counts as a jump; testing the hands after the release swallowed it.

## Tried and ruled out
- A cartoon knight on plastic holds: rejected, it looked like the other game. Reusing a map of the other game: the owner said no.
- A realistic man, also from a free model: too close to the original game.
- Several scenes in one Blender run: the 4 GB GPU crashes. One scene per run, with retries.

## Watch out
- Changing the map means rendering the cliff and its grip mask again and packing both, or hands grip thin air. A test climbs the whole cliff hand over hand and says where it gets stuck.

In the code: `src/features/games/swing/engine/swing-map.ts` (surfaceAt), `swing-physics.ts` (stepClimber), `swing-route.test.ts`, `scripts/game-art/swing/map.json`, `world.py`, `orang.py`, `pack.py`.
