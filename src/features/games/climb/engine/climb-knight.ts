// How a knight stands, runs, jumps and lands on screen; the player and the roped mate look the same way.
import type * as Phaser from "phaser";

import type { ArtBox } from "@/features/games/climb/engine/climb-skins";

/** The art is exported at 1.5 px per game pixel. */
export const ART_SCALE = 1 / 1.5;
/** Size of a climber against the rest of the art; the body that gets hit in climb-hazards.ts follows it. */
export const BODY_SCALE = 0.72;
const FRAME = { rise: 20, apex: 22, fall: 23, land: 25 } as const;

export type KnightPose = { x: number; h: number; vx: number; vh: number; facing: 1 | -1; standing: boolean; landing: boolean };

/** Pictures of the knight, and the colour over it: blue, red, and green for the third one on a rope. */
export const LOOKS = [{ texture: "knight", tint: 0xffffff }, { texture: "knight-2", tint: 0xffffff }, { texture: "knight", tint: 0xa8ff9e }] as const;

export function addKnight(scene: Phaser.Scene, look: number, depth: number): Phaser.GameObjects.Sprite {
  const { anims } = scene;
  const { texture, tint } = LOOKS[look % LOOKS.length];
  if (!anims.exists(`${texture}-run`)) {
    anims.create({ key: `${texture}-run`, frames: anims.generateFrameNumbers(texture, { start: 0, end: 11 }), frameRate: 22, repeat: -1 });
    anims.create({ key: `${texture}-idle`, frames: anims.generateFrameNumbers(texture, { start: 12, end: 19 }), frameRate: 8, repeat: -1 });
  }
  return scene.add.sprite(0, 0, texture, 12).setScale(ART_SCALE * BODY_SCALE).setDepth(depth).setTint(tint);
}

export function poseKnight(sprite: Phaser.GameObjects.Sprite, art: ArtBox, clock: number, pose: KnightPose) {
  const originX = art.ox / art.w;
  sprite
    .setPosition(pose.x, -pose.h)
    .setFlipX(pose.facing < 0)
    .setOrigin(pose.facing < 0 ? 1 - originX : originX, art.oy / art.h);
  const { key } = sprite.texture;
  if (!pose.standing) {
    const flutter = Math.floor(clock * 12) % 2;
    sprite.anims.stop();
    sprite.setFrame(Math.abs(pose.vh) < 170 ? FRAME.apex : (pose.vh > 0 ? FRAME.rise : FRAME.fall) + flutter);
  } else if (Math.abs(pose.vx) > 40) {
    sprite.anims.play(`${key}-run`, true);
  } else if (pose.landing) {
    sprite.anims.stop();
    sprite.setFrame(FRAME.land);
  } else {
    sprite.anims.play(`${key}-idle`, true);
  }
}
