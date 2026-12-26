// A block of sea: one shape and one small shader for the waves, the foam, the grid and the glassy sides.
import { BoxGeometry, CanvasTexture, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, RepeatWrapping, RGBAFormat, ShaderMaterial, Vector4 } from "three";

import type { LevelLook } from "@/features/games/sea/engine/sea-levels";

const NOISE = 256;
/** Water around the grid, in squares: it carries the letters and numbers. */
export const RIM = 0.85;
export const DEPTH = 1.5;

/** Tiling waves: how steep the surface is in x and z, how high it is, and thin bright lines where light gathers. */
export function waveTexture(): DataTexture {
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Whole numbers of waves across the picture, so that it tiles.
  const waves = Array.from({ length: 26 }, (_, index) => {
    const reach = 2 + Math.floor(index * 0.75);
    const angle = next() * Math.PI * 2;
    return { x: Math.round(Math.cos(angle) * reach), y: Math.round(Math.sin(angle) * reach), phase: next() * Math.PI * 2, size: 1 / (1.6 + reach) };
  });
  const height = new Float32Array(NOISE * NOISE);
  const lines = new Float32Array(NOISE * NOISE);
  for (let y = 0; y < NOISE; y++) {
    for (let x = 0; x < NOISE; x++) {
      let [sum, web] = [0, 0];
      waves.forEach((wave, index) => {
        const value = Math.sin(((x * wave.x + y * wave.y) / NOISE) * Math.PI * 2 + wave.phase);
        sum += value * wave.size;
        if (index < 7) web += value;
      });
      height[y * NOISE + x] = sum;
      lines[y * NOISE + x] = Math.max(0, 1 - Math.abs(web) * 0.55) ** 3;
    }
  }
  const at = (x: number, y: number) => height[((y + NOISE) % NOISE) * NOISE + ((x + NOISE) % NOISE)];
  const data = new Uint8Array(NOISE * NOISE * 4);
  const byte = (value: number) => Math.round(Math.min(1, Math.max(0, value * 0.5 + 0.5)) * 255);
  for (let y = 0; y < NOISE; y++) {
    for (let x = 0; x < NOISE; x++) data.set([byte((at(x + 1, y) - at(x - 1, y)) * 3.4), byte((at(x, y + 1) - at(x, y - 1)) * 3.4), byte(at(x, y) * 0.7), lines[y * NOISE + x] * 255], (y * NOISE + x) * 4);
  }
  const texture = new DataTexture(data, NOISE, NOISE, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uDepth;
varying vec3 vSpot;
varying vec3 vWorld;
varying vec3 vFace;
varying float vLift;
void main() {
  vec3 spot = position;
  float top = smoothstep(-uDepth, 0.0, spot.y);
  float lift = sin(spot.x * 1.1 + uTime * 1.3) * 0.032 + sin(spot.z * 1.5 - uTime * 1.05 + spot.x * 0.6) * 0.03 + sin((spot.x + spot.z) * 2.7 + uTime * 1.9) * 0.012;
  spot.y += lift * top * top;
  vLift = lift;
  vSpot = position;
  vFace = normal;
  vec4 world = modelMatrix * vec4(spot, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */ `
uniform sampler2D uWaves;
uniform sampler2D uNames;
uniform float uTime;
uniform float uDepth;
uniform float uSide;
uniform float uReach;
uniform vec3 uDeep;
uniform vec3 uMiddle;
uniform vec3 uPale;
uniform vec3 uFrame;
uniform vec4 uAim;
uniform vec4 uShips[SHIPS];
uniform float uLight;
varying vec3 vSpot;
varying vec3 vWorld;
varying vec3 vFace;
varying float vLift;
const vec3 SUN = vec3(-0.42, 0.78, 0.46);
void main() {
  vec3 color;
  if (vFace.y > 0.5) {
    vec2 at = vSpot.xz;
    vec4 a = texture2D(uWaves, at * 0.115 + vec2(uTime * 0.011, uTime * 0.007));
    vec4 b = texture2D(uWaves, at * 0.27 + vec2(-uTime * 0.017, uTime * 0.013));
    vec2 slope = (a.rg + b.rg - 1.0);
    vec3 normal = normalize(vec3(-slope.x * 0.75, 1.0, -slope.y * 0.75));
    vec3 eye = normalize(cameraPosition - vWorld);
    float high = clamp(a.b * 0.62 + b.b * 0.38 + vLift * 3.0, 0.0, 1.0);
    color = mix(uDeep, uMiddle, smoothstep(0.18, 0.72, high));
    color = mix(color, uPale, smoothstep(0.6, 1.0, high) * 0.42);
    float light = a.a * b.a;
    color += uPale * (a.a * 0.09 + light * 0.55);
    float glance = pow(1.0 - max(dot(normal, eye), 0.0), 3.0);
    color = mix(color, vec3(0.66, 0.88, 0.98) * uLight, glance * 0.5 * uLight);
    vec3 halfway = normalize(normalize(SUN) + eye);
    color += vec3(1.0, 0.95, 0.82) * pow(max(dot(normal, halfway), 0.0), 130.0) * 0.85 * uLight;
    // Every ship darkens the water under it and wears a line of foam.
    for (int index = 0; index < SHIPS; index++) {
      vec4 ship = uShips[index];
      if (ship.x > 900.0) continue;
      vec2 keel = ship.zw - ship.xy;
      float along = clamp(dot(at - ship.xy, keel) / max(dot(keel, keel), 0.001), 0.0, 1.0);
      float away = length(at - ship.xy - keel * along);
      color *= 1.0 - 0.5 * smoothstep(0.62, 0.18, away);
      color = mix(color, vec3(0.93, 0.99, 1.0), smoothstep(0.13, 0.0, abs(away - 0.4 - (b.b - 0.5) * 0.22)) * (0.35 + 0.65 * a.b));
    }
    // Foam along the edge of the block.
    float edge = uReach - max(abs(at.x), abs(at.y));
    color = mix(color, vec3(0.93, 0.99, 1.0), smoothstep(0.2, 0.0, edge + (b.b - 0.5) * 0.26) * 0.7);
    // The grid, as sharp as the screen allows, bent a little by the waves.
    vec2 cell = at + uSide * 0.5 + slope * 0.035;
    vec2 wide = fwidth(cell);
    vec2 line = abs(fract(cell - 0.5) - 0.5);
    float inside = step(0.0, min(cell.x, cell.y)) * step(max(cell.x, cell.y), uSide);
    float grid = 1.0 - min(smoothstep(vec2(0.0), wide * 1.1 + 0.012, line).x, smoothstep(vec2(0.0), wide * 1.1 + 0.012, line).y);
    color = mix(color, vec3(0.9, 0.98, 1.0), grid * inside * 0.5);
    vec2 off = abs(at) - uSide * 0.5;
    float frame = abs(max(off.x, off.y));
    color = mix(color, uFrame, (1.0 - smoothstep(0.028, 0.028 + max(wide.x, wide.y) * 1.2, frame)) * 0.95);
    // The square aimed at glows, with its row and column.
    // uAim.w: how many squares wide.
    vec2 aim = abs(cell - uAim.xy - uAim.w * 0.5);
    float row = max(step(aim.x, uAim.w * 0.5), step(aim.y, uAim.w * 0.5)) * inside;
    color += uPale * uAim.z * row * 0.09;
    color = mix(color, uFrame, uAim.z * step(max(aim.x, aim.y), uAim.w * 0.5) * 0.45);
    vec4 name = texture2D(uNames, at / (2.0 * uReach) + 0.5);
    color = mix(color, vec3(1.0), name.a * 0.96);
  } else {
    // The sides: light falls in from above and gets lost on the way down.
    float down = clamp(-vSpot.y / uDepth, 0.0, 1.0);
    float along = abs(vFace.x) > 0.5 ? vSpot.z : vSpot.x;
    vec4 a = texture2D(uWaves, vec2(along * 0.12 + uTime * 0.008, down * 0.24 - uTime * 0.01));
    vec4 b = texture2D(uWaves, vec2(along * 0.31 - uTime * 0.012, down * 0.1));
    color = mix(uPale, uMiddle, smoothstep(0.0, 0.3, down));
    color = mix(color, uDeep * 0.62, smoothstep(0.2, 1.0, down));
    color += uPale * a.a * b.b * 0.4 * (1.0 - down);
    color += uPale * 0.22 * smoothstep(0.45, 0.9, b.b) * (1.0 - down);
    color = mix(color, vec3(0.94, 1.0, 1.0), smoothstep(0.085, 0.0, down + (b.b - 0.5) * 0.09) * 0.85);
    color *= abs(vFace.x) > 0.5 ? 0.72 : 1.0;
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`;

const LETTERS = "ABCDEFGHIJKL";

function names(side: number): CanvasTexture {
  const picture = document.createElement("canvas");
  picture.width = picture.height = 1024;
  const context = picture.getContext("2d")!;
  const unit = 1024 / (side + 2 * RIM);
  context.fillStyle = "white";
  context.font = `800 ${Math.round(unit * 0.44)}px system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (let index = 0; index < side; index++) {
    const along = (RIM + index + 0.5) * unit;
    context.fillText(LETTERS[index], along, RIM * 0.52 * unit);
    context.fillText(String(index + 1), RIM * 0.5 * unit, along);
  }
  const texture = new CanvasTexture(picture);
  // Read with x and z of the water, which both start at the far left corner.
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture;
}

export type SeaBlock = { mesh: Mesh<BoxGeometry, ShaderMaterial>; /** Lights the block `reach` squares wide from this square on, with its rows and columns; null: none. */ aim: (cell: number | null, reach: number) => void; /** First and last square of every ship that lies on the water. */ ships: (list: readonly (readonly number[])[]) => void };
/** Ships in one fleet. */
const SHIPS = 4;
const NOWHERE = 999;

/** `side` squares a side; the rival's sea is darker, with a golden frame. */
export function seaBlock(side: number, enemy: boolean, waves: DataTexture, { water, light }: LevelLook): SeaBlock {
  const [deep, middle, pale] = water.map((color, index) => new Color(color).multiplyScalar(enemy ? [0.72, 0.7, 0.72][index] : 1));
  const reach = side / 2 + RIM;
  const shape = new BoxGeometry(reach * 2, DEPTH, reach * 2, 44, 4, 44);
  shape.translate(0, -DEPTH / 2, 0);
  const at = new Vector4(0, 0, 0, 0);
  const berths = Array.from({ length: SHIPS }, () => new Vector4(NOWHERE));
  const look = new ShaderMaterial({
    defines: { SHIPS },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uDepth: { value: DEPTH },
      uSide: { value: side },
      uReach: { value: reach },
      uWaves: { value: waves },
      uNames: { value: names(side) },
      uDeep: { value: deep },
      uMiddle: { value: middle },
      uPale: { value: pale },
      uFrame: { value: new Color(enemy ? "hsl(42, 100%, 64%)" : "hsl(180, 100%, 94%)") },
      uLight: { value: light },
      uAim: { value: at },
      uShips: { value: berths },
    },
  });
  return {
    mesh: new Mesh(shape, look),
    aim: (cell, reach) => {
      if (cell === null) at.z = 0;
      else at.set(cell % side, Math.floor(cell / side), 1, reach);
    },
    ships: (list) => berths.forEach((berth, index) => {
      const ship = list[index];
      if (!ship) return berth.set(NOWHERE, 0, 0, 0);
      const [bow, end] = [ship[0], ship[ship.length - 1]].map((cell) => [(cell % side) + 0.5 - side / 2, Math.floor(cell / side) + 0.5 - side / 2]);
      return berth.set(bow[0], bow[1], end[0], end[1]);
    }),
  };
}

/** How high the water stands at a spot of a block, the same sum as in the shader: ships ride on it. */
export const swell = (x: number, z: number, time: number) => Math.sin(x * 1.1 + time * 1.3) * 0.032 + Math.sin(z * 1.5 - time * 1.05 + x * 0.6) * 0.03;
