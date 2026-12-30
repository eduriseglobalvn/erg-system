// The maze in 3D, seen from above at a slant: blocks, crates and water built in code, players as flat pictures that face
// the camera. Made for school computers with 4 GB and integrated graphics: walls, crates, balloons, the splash and the
// things on the floor are one draw call each (instancing), nothing casts a shadow, nothing is drawn after the scene,
// and destroy() frees everything it made.
import {
  BoxGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, ExtrudeGeometry, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  LinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, PlaneGeometry, RingGeometry, Scene,
  Shape, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer, type BufferGeometry, type Material, type Texture,
} from "three";

import { CHEST, CHEST_SHUT, CRATE, WALL, reachOf, seatColor, type PopTable } from "@/features/games/pop/engine/pop-model";
import { SHEET, frameOf, type PopSheet } from "@/features/games/pop/engine/pop-sheet";
import { POWER_ITEMS, THEMES, chestArt, crateColor, itemArt, themeNo, type PopTheme } from "@/features/games/pop/engine/pop-theme";
import { BREAK_MS, HUD_ROOM, fuse, puffSize, scatter, type PawnShow, type PopFrame, type PopView } from "@/features/games/pop/engine/pop-view";

const PIXEL_RATIOS = [1.5, 1, 0.75] as const;
const FOV = 36;
/** Where the camera stands from the middle of the board: nearly overhead, so no block hides the square behind it. */
const LOOK_FROM = new Vector3(0, 1, 0.42).normalize();
/** Blocks are low for the same reason. */
const BLOCK_HIGH = 0.66;
const PAWN_SIZE = 1.5;
/** A character is a flat picture facing the camera, so it leans back into the wall behind it: drawn this much nearer the camera, the wall no longer cuts its head off. */
const PAWN_NEARER = 0.6;
const PUFFS_A_SQUARE = 3;
const SEATS = 8;
const TILE_PIXELS = 48;
/** Room for the walls and crates of the biggest board there may ever be. */
const SQUARES = 400;

function canvasOf(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) paint(ctx);
  return canvas;
}

function textureOf(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // Sizes that are no power of two: no mip chain, which also keeps the memory down.
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  return texture;
}

const floorArt = (w: number, h: number, theme: PopTheme) => canvasOf(w * TILE_PIXELS, h * TILE_PIXELS, (ctx) => {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      ctx.fillStyle = theme.floor[(x + y) % 2];
      ctx.fillRect(x * TILE_PIXELS, y * TILE_PIXELS, TILE_PIXELS, TILE_PIXELS);
      ctx.fillStyle = theme.seam;
      ctx.fillRect(x * TILE_PIXELS, (y + 1) * TILE_PIXELS - 3, TILE_PIXELS, 3);
    }
  }
});

/** A block that never breaks: a lit edge above and to the left, a dark one below and to the right. */
const wallArt = (theme: PopTheme) => canvasOf(64, 64, (ctx) => {
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(0, 0, 58, 58);
  ctx.fillStyle = theme.wall;
  ctx.fillRect(6, 6, 52, 52);
  ctx.fillStyle = theme.wallLight;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(14, 14, 16, 6);
});

/** A toy block in white, coloured by the crate that wears it: a lit top-left, a dark frame, a stud in the middle. */
const crateArt = () => canvasOf(64, 64, (ctx) => {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = "rgba(0,0,0,.28)";
  ctx.lineWidth = 7;
  ctx.strokeRect(3, 3, 58, 58);
  ctx.fillStyle = "rgba(0,0,0,.12)";
  ctx.beginPath();
  ctx.arc(34, 34, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(32, 32, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.07)";
  ctx.beginPath();
  ctx.arc(32, 32, 9, 0, Math.PI * 2);
  ctx.fill();
});

const groundArt = (theme: PopTheme) => canvasOf(128, 128, (ctx) => {
  const glow = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  glow.addColorStop(0, theme.ground[0]);
  glow.addColorStop(1, theme.ground[1]);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
});

function nameArt(name: string, color: string) {
  return canvasOf(256, 64, (ctx) => {
    ctx.font = "700 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = Math.min(244, ctx.measureText(name).width + 28);
    ctx.fillStyle = "rgba(16,24,56,.78)";
    ctx.beginPath();
    ctx.roundRect(128 - width / 2, 10, width, 44, 22);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(name, 128, 33, 220);
  });
}

function starShape() {
  const shape = new Shape();
  for (let point = 0; point < 10; point++) {
    const radius = point % 2 ? 0.12 : 0.27;
    const angle = (point / 10) * Math.PI * 2 + Math.PI / 2;
    if (point === 0) shape.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    else shape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false }).translate(0, 0, -0.05);
}

type Piece = { sprite: Sprite; texture: Texture; sheet: PopSheet; tag: Sprite; name: string };

/** Starts the 3D board in `parent`. `onLost`: the graphics context is gone, the caller puts the flat board there. */
export function startPop3d(parent: HTMLElement, onLost: () => void): PopView {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  let quality = 0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, PIXEL_RATIOS[quality]));
  const canvas = renderer.domElement;
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
  canvas.setAttribute("aria-hidden", "true");
  parent.appendChild(canvas);

  const scene = new Scene();
  scene.background = new Color("#1c2c5e");
  scene.add(new HemisphereLight("#ffffff", "#9a8468", 1.5));
  const sun = new DirectionalLight("#fff4dc", 1.6);
  sun.position.set(-4, 10, 6);
  scene.add(sun);
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 80);

  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const textures: Texture[] = [];
  const keep = <T extends BufferGeometry | Material | Texture>(thing: T): T => {
    if ("isTexture" in thing) textures.push(thing);
    else if ("isMaterial" in thing) materials.push(thing);
    else geometries.push(thing);
    return thing;
  };
  const lambert = (options: ConstructorParameters<typeof MeshLambertMaterial>[0]) => keep(new MeshLambertMaterial(options));
  const many = (geometry: BufferGeometry, material: Material, count: number) => {
    const mesh = new InstancedMesh(keep(geometry), material, count);
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  const groundLook = keep(new MeshBasicMaterial());
  const ground = new Mesh(keep(new PlaneGeometry(70, 70)), groundLook);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);
  let floor: Mesh | null = null;

  const box = new BoxGeometry(1, 1, 1);
  const rimLook = lambert({});
  const rim = many(box, rimLook, 4);
  const wallLook = lambert({});
  const walls = many(box, wallLook, SQUARES);
  const crateLook = lambert({ map: keep(textureOf(crateArt())) });
  const crates = many(box, crateLook, SQUARES);
  const broken = many(box, crateLook, 32);
  const kernels = many(new SphereGeometry(0.3, 14, 10).scale(1, 1.12, 1), lambert({ color: "#ffffff", emissive: "#0c3f7a" }), 32);
  const puffs = many(new IcosahedronGeometry(0.42, 1), lambert({ color: "#8fdcff", emissive: "#1d6fb0", flatShading: true }), 300);
  const stars = many(starShape(), lambert({ color: "#ffcf33", emissive: "#7a5200" }), 64);
  const chests = many(box, lambert({ map: keep(textureOf(chestArt())) }), 8);
  // Where the water of the balloons on the board will be: a player sees which squares to leave.
  const warnLook = keep(new MeshBasicMaterial({ color: "#0a6cff", transparent: true, opacity: 0.5, depthWrite: false }));
  const warns = many(new PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2), warnLook, SQUARES);
  const rings = many(new RingGeometry(0.3, 0.46, 24).rotateX(-Math.PI / 2), keep(new MeshBasicMaterial({ color: "#ffffff" })), SEATS);
  // A power lies as a badge tilted towards the camera.
  const badge = new PlaneGeometry(0.78, 0.78).rotateX(-0.75);
  const powers = POWER_ITEMS.map((item) => ({ item, mesh: many(badge, keep(new MeshBasicMaterial({ map: keep(textureOf(itemArt(item))), alphaTest: 0.5 })), 64) }));
  const bubbles = many(new SphereGeometry(0.74, 16, 12), keep(new MeshBasicMaterial({ color: "#c9f0ff", transparent: true, opacity: 0.38, depthWrite: false })), SEATS);
  // Around a player who is answering at a chest: nothing reaches them.
  const halos = many(new SphereGeometry(0.7, 14, 10), keep(new MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: 0.4, depthWrite: false })), SEATS);
  const arrow = new Mesh(keep(new ConeGeometry(0.16, 0.3, 4).rotateX(Math.PI)), keep(new MeshBasicMaterial({ color: "#ffd84d" })));
  scene.add(arrow);

  const pieces = new Map<string, Piece>();
  const sheets = new Map<PopSheet, Texture>();
  const spot = new Object3D();
  const tint = new Color();
  let size = { w: 0, h: 0 };
  let maze = -1;
  let dressed = -1;
  const lookOf = (art: HTMLCanvasElement, last: Texture | null) => {
    last?.dispose();
    return textureOf(art);
  };
  /** The colours of a map: every round has the next one. */
  function dress(no: number) {
    dressed = no;
    const theme = THEMES[no];
    scene.background = new Color(theme.ground[1]);
    groundLook.map = lookOf(groundArt(theme), groundLook.map);
    wallLook.map = lookOf(wallArt(theme), wallLook.map);
    rimLook.color.set(theme.rim);
    for (const look of [groundLook, wallLook]) look.needsUpdate = true;
    if (floor && size.w) {
      const floorLook = floor.material as MeshLambertMaterial;
      floorLook.map = lookOf(floorArt(size.w, size.h, theme), floorLook.map);
      floorLook.needsUpdate = true;
    }
  }
  let dead = false;

  const place = (mesh: InstancedMesh, index: number, x: number, y: number, z: number, scale = 1, turn = 0) => {
    spot.position.set(x, y, z);
    spot.rotation.set(0, turn, 0);
    spot.scale.setScalar(scale);
    spot.updateMatrix();
    mesh.setMatrixAt(index, spot.matrix);
  };
  const flush = (mesh: InstancedMesh, count: number, colors = false) => {
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  /** Pulls the camera back until the whole board, its rim and a standing player fit the window. */
  function frameBoard() {
    const { w, h } = size;
    if (!w) return;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    // The picture is pushed down by half of what the panels take more above than below, and fitted into what is left.
    const open = Math.max(0.5, (height - HUD_ROOM.top - HUD_ROOM.bottom) / height);
    camera.setViewOffset(width, height, 0, -(HUD_ROOM.top - HUD_ROOM.bottom) / 2, width, height);
    const corners = [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [0, 1.7].map((y) => new Vector3(sx * (w / 2 + 0.7), y, sz * (h / 2 + 0.7)))));
    const target = new Vector3(0, 0, 0.2);
    let distance = 20;
    for (let pass = 0; pass < 4; pass++) {
      camera.position.copy(target).addScaledVector(LOOK_FROM, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const reach = Math.max(...corners.map((corner) => {
        const seen = corner.clone().project(camera);
        return Math.max(Math.abs(seen.x), Math.abs(seen.y) / open);
      }));
      distance *= reach / 0.94;
    }
    // The whole board, always: a player has to see every rival and every balloon.
    camera.position.copy(target).addScaledVector(LOOK_FROM, distance);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function resize() {
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    frameBoard();
  }

  function build(table: PopTable) {
    const { w, h } = table;
    if (w !== size.w || h !== size.h) {
      size = { w, h };
      if (floor) scene.remove(floor);
      floor = new Mesh(keep(new PlaneGeometry(w, h)), lambert({}));
      dressed = -1;
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);
      const sides: [number, number, number, number][] = [[0, -h / 2 - 0.3, w + 1.2, 0.6], [0, h / 2 + 0.3, w + 1.2, 0.6], [-w / 2 - 0.3, 0, 0.6, h], [w / 2 + 0.3, 0, 0.6, h]];
      sides.forEach(([x, z, wide, deep], index) => {
        spot.position.set(x, 0.3, z);
        spot.rotation.set(0, 0, 0);
        spot.scale.set(wide, 0.6, deep);
        spot.updateMatrix();
        rim.setMatrixAt(index, spot.matrix);
      });
      flush(rim, 4);
      frameBoard();
    }
    if (themeNo(table.round) !== dressed) dress(themeNo(table.round));
    let wallCount = 0;
    let crateCount = 0;
    table.cells.forEach((kind, cell) => {
      const x = (cell % w) - (w - 1) / 2;
      const z = Math.floor(cell / w) - (h - 1) / 2;
      if (wallCount >= SQUARES || crateCount >= SQUARES) return;
      if (kind === WALL) {
        spot.position.set(x, BLOCK_HIGH / 2, z);
        spot.rotation.set(0, 0, 0);
        spot.scale.set(0.96, BLOCK_HIGH, 0.96);
        spot.updateMatrix();
        walls.setMatrixAt(wallCount++, spot.matrix);
      } else if (kind === CRATE) {
        spot.position.set(x, BLOCK_HIGH * 0.45, z);
        spot.rotation.set(0, 0, 0);
        spot.scale.set(0.86, BLOCK_HIGH * 0.9, 0.86);
        spot.updateMatrix();
        crates.setMatrixAt(crateCount, spot.matrix);
        crates.setColorAt(crateCount++, tint.set(crateColor(THEMES[dressed], cell)));
      }
    });
    flush(walls, wallCount);
    flush(crates, crateCount, true);
  }

  function pieceOf(show: PawnShow, sheet: PopSheet) {
    const { id, name, seat } = show.pawn;
    let piece = pieces.get(id);
    if (piece && (piece.sheet !== sheet || piece.name !== name)) {
      scene.remove(piece.sprite, piece.tag);
      piece.texture.dispose();
      piece.sprite.material.dispose();
      piece.tag.material.map?.dispose();
      piece.tag.material.dispose();
      pieces.delete(id);
      piece = undefined;
    }
    if (!piece) {
      let shared = sheets.get(sheet);
      if (!shared) {
        shared = keep(textureOf(sheet));
        sheets.set(sheet, shared);
      }
      // Its own window on the shared picture: every player shows another frame.
      const texture = shared.clone();
      texture.needsUpdate = true;
      const sprite = new Sprite(new SpriteMaterial({ map: texture, alphaTest: 0.35 }));
      sprite.center.set(0.5, 1 - SHEET.oy / SHEET.frame);
      sprite.scale.set(PAWN_SIZE, PAWN_SIZE, 1);
      const tag = new Sprite(new SpriteMaterial({ map: textureOf(nameArt(name, seatColor(seat))), transparent: true, depthTest: false }));
      tag.scale.set(1.9, 0.475, 1);
      tag.renderOrder = 5;
      scene.add(sprite, tag);
      piece = { sprite, texture, sheet, tag, name };
      pieces.set(id, piece);
    }
    return piece;
  }

  const nearer = new Vector3();
  const pale = new Color("#e6f7ff");
  const shut = new Color("#8d8d8d");
  const open = new Color("#ffffff");
  const wet = new Set<number>();
  function draw(frame: PopFrame) {
    if (dead) return;
    const { table, t, ms, calm } = frame;
    if (frame.maze !== maze || table.w !== size.w) {
      maze = frame.maze;
      build(table);
    }
    const { w, h } = table;
    const at = (cell: number) => [(cell % w) - (w - 1) / 2, Math.floor(cell / w) - (h - 1) / 2] as const;
    const wave = (period: number, phase = 0) => (calm ? 0 : Math.sin(ms / period + phase));

    let count = 0;
    wet.clear();
    for (const kernel of table.kernels.values()) {
      const [x, z] = at(kernel.cell);
      const hot = fuse(kernel.at, t, table.rules.fuseMs);
      // A water balloon in its owner's colour: swells faster and pales as its time runs out.
      const swell = calm ? 1 : 1 + 0.1 * Math.sin(ms / (110 - 70 * hot)) + 0.12 * hot;
      place(kernels, count, x, 0.3, z, swell);
      kernels.setColorAt(count++, tint.set(seatColor(kernel.seat)).lerp(pale, Math.max(0, hot * 1.6 - 0.6)));
      for (const cell of reachOf(table, kernel)) wet.add(cell);
    }
    flush(kernels, count, true);

    count = 0;
    for (const cell of wet) {
      if (table.cells[cell] === CRATE || count >= SQUARES) continue;
      const [x, z] = at(cell);
      place(warns, count++, x, 0.04, z);
    }
    flush(warns, count);
    warnLook.opacity = 0.6 + 0.15 * wave(120);

    count = 0;
    table.cells.forEach((kind, cell) => {
      if ((kind !== CHEST && kind !== CHEST_SHUT) || count >= 8) return;
      const [x, z] = at(cell);
      const ready = kind === CHEST;
      place(chests, count, x, ready ? 0.4 + 0.04 * wave(300, cell) : 0.3, z, ready ? 0.8 : 0.6);
      chests.setColorAt(count++, ready ? open : shut);
    });
    flush(chests, count, true);

    count = 0;
    for (const { cell, from } of frame.blasts) {
      const open = puffSize(ms - from, table.rules.blastMs);
      if (open <= 0) continue;
      const [x, z] = at(cell);
      for (let puff = 0; puff < PUFFS_A_SQUARE && count < 300; puff++) {
        const dx = (scatter(cell, puff) - 0.5) * 0.5;
        const dz = (scatter(cell, puff + 7) - 0.5) * 0.5;
        place(puffs, count++, x + dx, 0.34 + puff * 0.2, z + dz, open * (0.75 + scatter(cell, puff + 3) * 0.5), scatter(cell, puff + 11) * 6);
      }
    }
    flush(puffs, count);

    count = 0;
    for (const { cell, from } of frame.breaking) {
      const gone = (ms - from) / BREAK_MS;
      if (gone < 0 || gone >= 1 || count >= 32) continue;
      const [x, z] = at(cell);
      place(broken, count, x, 0.3 + gone * 0.5, z, 0.8 * (1 - gone), gone * 2.4);
      broken.setColorAt(count++, tint.set(crateColor(THEMES[dressed], cell)));
    }
    flush(broken, count, true);

    let starCount = 0;
    const powerCounts = powers.map(() => 0);
    for (const [cell, item] of table.items) {
      const [x, z] = at(cell);
      const y = 0.42 + 0.06 * wave(300, cell);
      const turn = calm ? 0.4 : ms / 600 + cell;
      const power = powers.findIndex((one) => one.item === item);
      if (item === "STAR" && starCount < 64) place(stars, starCount++, x, y, z, 1, turn);
      else if (power >= 0 && powerCounts[power] < 64) place(powers[power].mesh, powerCounts[power]++, x, y, z, 1 + 0.05 * wave(260, cell));
    }
    flush(stars, starCount);
    powers.forEach((one, index) => flush(one.mesh, powerCounts[index]));

    let ringCount = 0;
    let haloCount = 0;
    let bubbleCount = 0;
    const shown = new Set<string>();
    arrow.visible = false;
    for (const show of frame.pawns) {
      const { pawn } = show;
      if (!show.sheet) continue;
      const piece = pieceOf(show, show.sheet);
      shown.add(pawn.id);
      const x = show.x - (w - 1) / 2;
      const z = show.y - (h - 1) / 2;
      // Trapped: floats in a bubble on its square until a right answer lets it out or the bubble bursts.
      const bubbled = pawn.trap > 0;
      // Soaked and drying at the seat, or just back: blinks; without motion it stays visible instead.
      const safe = !bubbled && (pawn.down > 0 || t < pawn.safe);
      piece.sprite.visible = !pawn.away && (!safe || calm || Math.floor(ms / 110) % 2 === 0);
      piece.tag.visible = !pawn.away;
      if (pawn.away) continue;

      const index = frameOf(show.facing, show.walking, ms, calm);
      const column = index % SHEET.columns;
      const row = Math.floor(index / SHEET.columns);
      piece.texture.repeat.set((show.flip ? -1 : 1) / SHEET.columns, 1 / SHEET.rows);
      piece.texture.offset.set((column + (show.flip ? 1 : 0)) / SHEET.columns, 1 - (row + 1) / SHEET.rows);
      const lift = bubbled ? 0.3 + 0.08 * wave(260, pawn.seat) : 0;
      const shrink = bubbled ? 0.82 : 1;
      piece.sprite.position.set(x, 0.02 + lift, z);
      // Along its own line of sight, so it stays on its square on screen.
      piece.sprite.position.addScaledVector(nearer.copy(camera.position).sub(piece.sprite.position).normalize(), PAWN_NEARER);
      piece.sprite.scale.set(PAWN_SIZE * shrink, PAWN_SIZE * shrink, 1);
      piece.sprite.material.rotation = bubbled && !calm ? 0.12 * wave(330, pawn.seat) : 0;
      piece.tag.position.set(x, 1.78 + lift, z);

      if (bubbled) {
        if (bubbleCount < SEATS) place(bubbles, bubbleCount++, x, 0.72 + lift, z, 1 + 0.03 * wave(200, pawn.seat));
      } else {
        place(rings, ringCount, x, 0.03, z, show.me ? 1.12 : 1);
        rings.setColorAt(ringCount++, tint.set(seatColor(pawn.seat)));
        if (pawn.chest && haloCount < SEATS) place(halos, haloCount++, x, 0.62, z, 1 + 0.04 * wave(200));
        if (show.me) {
          arrow.visible = true;
          arrow.position.set(x, 2.02 + 0.08 * wave(220), z);
          arrow.rotation.y = calm ? 0 : ms / 500;
        }
      }
    }
    flush(rings, ringCount, true);
    flush(halos, haloCount);
    flush(bubbles, bubbleCount);
    for (const [id, piece] of pieces) {
      if (shown.has(id)) continue;
      piece.sprite.visible = false;
      piece.tag.visible = false;
    }

    renderer.render(scene, camera);
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (!dead) onLost();
  });
  resize();

  return {
    kind: "3d",
    draw,
    resize,
    lower() {
      if (quality >= PIXEL_RATIOS.length - 1) return false;
      quality += 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, PIXEL_RATIOS[quality]));
      resize();
      return true;
    },
    destroy() {
      if (dead) return;
      dead = true;
      for (const piece of pieces.values()) {
        piece.texture.dispose();
        piece.sprite.material.dispose();
        piece.tag.material.map?.dispose();
        piece.tag.material.dispose();
      }
      pieces.clear();
      scene.traverse((child) => {
        if (child instanceof InstancedMesh) child.dispose();
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const texture of textures) texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
