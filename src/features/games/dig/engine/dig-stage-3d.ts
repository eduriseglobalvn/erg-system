// The minefield in 3D: low-poly pieces built in code, lit without shadows, and drawn only while something moves.
// Made for school computers with 4 GB and integrated graphics: the squares are one instanced mesh, the mines four, the
// numbers one texture, a few dozen draw calls in all. Everything it creates is freed by destroy().
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, Plane,
  PlaneGeometry, Points, PointsMaterial, Raycaster, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
  type Material,
} from "three";

import { GOLD, PLAIN, RIGHT, STEEL, WRONG, drawHint, drawLock, drawNumber } from "@/features/games/dig/engine/dig-draw";
import type { DigEvents, DigStage } from "@/features/games/dig/engine/dig-stage";
import { FREE, HOLE, LOCKED, around, isMine, preview } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

const MOST = 8 * 8;
const MOST_MINES = 12;
const MAX_PIXEL_RATIO = 1.5;
const FACE_PIXELS = 1024;
const FOV = 36;
const TALL = 0.36;
const FACE_Y = TALL + 0.012;
const MINE_Y = TALL + 0.3;
const LIFT = 0.55;
const RISE_MS = 260;
const RISE_STEP_MS = 22;
const HOP_MS = 320;
const PUFF_MS = 600;
const CONFETTI_MS = 2200;
/** Frames slower than this, many in a row, send the game to the flat board. */
const SLOW_FRAME_MS = 66;
const SLOW_FRAMES = 24;

const lambert = (color: string) => new MeshLambertMaterial({ color });
const faceted = (color: string) => new MeshLambertMaterial({ color, flatShading: true });

function free(root: Object3D) {
  root.traverse((child) => {
    const mesh = child as Mesh;
    mesh.geometry?.dispose();
    const materials = (Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) as (Material & { map?: { dispose: () => void } | null })[];
    for (const material of materials) {
      material.map?.dispose();
      material.dispose();
    }
  });
}

/** A soft dark disc on the grass: the only shadow there is, and it costs a few triangles. */
function shade(radius: number) {
  const disc = new Mesh(new CircleGeometry(radius, 16), new MeshBasicMaterial({ color: "rgb(20,60,20)", transparent: true, opacity: 0.22, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.012;
  return disc;
}

function tree() {
  const group = new Group();
  const trunk = new Mesh(new CylinderGeometry(0.1, 0.14, 0.7, 6), lambert("rgb(140,96,58)"));
  trunk.position.y = 0.35;
  group.add(trunk, shade(0.75));
  const layers: [number, number, string][] = [[1.0, 0.62, "rgb(46,148,78)"], [1.45, 0.5, "rgb(60,168,90)"], [1.85, 0.36, "rgb(80,186,104)"]];
  for (const [y, radius, color] of layers) {
    const layer = new Mesh(new ConeGeometry(radius, 0.75, 7), faceted(color));
    layer.position.y = y;
    group.add(layer);
  }
  return group;
}

/** A yellow warning board on a post: the field is mined. */
function sign() {
  const group = new Group();
  const post = new Mesh(new CylinderGeometry(0.04, 0.04, 0.9, 5), lambert("rgb(120,84,50)"));
  post.position.y = 0.45;
  const board = new Mesh(new BoxGeometry(0.52, 0.52, 0.05), lambert("rgb(255,204,40)"));
  board.position.y = 0.95;
  board.rotation.z = Math.PI / 4;
  const ink = new MeshBasicMaterial({ color: "rgb(40,36,30)" });
  const bar = new Mesh(new BoxGeometry(0.07, 0.22, 0.07), ink);
  bar.position.y = 1.0;
  const dot = new Mesh(new BoxGeometry(0.07, 0.07, 0.07), ink);
  dot.position.y = 0.8;
  group.add(post, board, bar, dot, shade(0.35));
  return group;
}

/** A little red flag, as the ones a minesweeper plants. */
function flag() {
  const group = new Group();
  const pole = new Mesh(new CylinderGeometry(0.03, 0.03, 1.1, 5), lambert("rgb(240,240,240)"));
  pole.position.y = 0.55;
  const cloth = new Mesh(new ConeGeometry(0.2, 0.42, 3), faceted("rgb(232,52,48)"));
  cloth.rotation.z = -Math.PI / 2;
  cloth.scale.z = 0.2;
  cloth.position.set(0.22, 0.92, 0);
  group.add(pole, cloth, shade(0.25));
  return group;
}

function bush() {
  const group = new Group();
  [[0, 0.28], [0.3, 0.2], [-0.26, 0.22]].forEach(([x, radius]) => {
    const leaf = new Mesh(new IcosahedronGeometry(radius, 0), faceted("rgb(56,150,80)"));
    leaf.position.set(x, radius * 0.7, 0);
    group.add(leaf);
  });
  group.add(shade(0.55));
  return group;
}

function rock(radius: number) {
  const group = new Group();
  const stone = new Mesh(new IcosahedronGeometry(radius, 0), faceted("rgb(150,156,164)"));
  stone.position.y = radius * 0.5;
  stone.scale.y = 0.7;
  group.add(stone, shade(radius * 1.3));
  return group;
}

/** The water around the island, painted once: pale over the sand bank, two lines of foam, deep blue further out. */
function lagoon(deep: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext("2d");
  if (pen) {
    const water = pen.createRadialGradient(256, 256, 256 * 0.3, 256, 256, 256);
    water.addColorStop(0, "rgb(190,244,240)");
    water.addColorStop(0.16, "rgb(96,214,220)");
    water.addColorStop(0.5, "rgb(40,170,204)");
    water.addColorStop(1, deep);
    pen.fillStyle = water;
    pen.fillRect(0, 0, 512, 512);
    pen.strokeStyle = "rgba(255,255,255,.8)";
    [[0.375, 5], [0.43, 2.5], [0.5, 1.5]].forEach(([radius, width]) => {
      pen.lineWidth = width;
      pen.beginPath();
      pen.arc(256, 256, 256 * radius, 0, Math.PI * 2);
      pen.stroke();
    });
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Specks thrown up from one spot: dust where a mine lands, coloured paper over a finished board. */
function specks(count: number, size: number, colors: readonly string[]) {
  const geometry = new BufferGeometry();
  const tint = new Float32Array(count * 3);
  const color = new Color();
  for (let i = 0; i < count; i++) color.set(colors[i % colors.length]).toArray(tint, i * 3);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("color", new BufferAttribute(tint, 3));
  const points = new Points(geometry, new PointsMaterial({ size, vertexColors: true, transparent: true, depthWrite: false }));
  points.visible = false;
  points.frustumCulled = false;
  return points;
}

export function startDig3d(parent: HTMLElement, events: DigEvents, onLost: () => void, onShown: () => void): DigStage {
  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", cursor: "pointer", visibility: "hidden" });
  parent.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 120);
  scene.add(new HemisphereLight("rgb(234,248,255)", "rgb(170,214,150)", 1.7));
  const sun = new DirectionalLight("rgb(255,244,214)", 1.6);
  sun.position.set(4, 8, 3);
  scene.add(sun);

  // ---- the island: `land` is a disc of radius 1, scaled with the side of the board; the squares are 1 wide ------
  const DEEP = "rgb(22,128,176)";
  const land = new Group();
  const sea = new Mesh(new CircleGeometry(90, 24), new MeshBasicMaterial({ color: DEEP }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.5;
  const shallows = new Mesh(new CircleGeometry(3, 48), new MeshBasicMaterial({ map: lagoon(DEEP) }));
  shallows.rotation.x = -Math.PI / 2;
  shallows.position.y = -0.47;
  const beach = new Mesh(new CylinderGeometry(1.04, 1.1, 0.3, 48), lambert("rgb(238,214,160)"));
  beach.position.y = -0.33;
  const meadow = new Mesh(new CylinderGeometry(0.97, 1.03, 0.5, 48), lambert("rgb(124,202,98)"));
  meadow.position.y = -0.25;
  land.add(shallows, beach, meadow);
  scene.add(sea, land);
  // Where the things on the grass stand, in half sides of the board from its middle.
  const props: { node: Object3D; x: number; z: number; turn: number }[] = [
    { node: tree(), x: -1.1, z: -1.02, turn: 0.4 },
    { node: tree(), x: 1.14, z: -0.94, turn: 2.6 },
    { node: tree(), x: -1.14, z: 0.97, turn: 4.4 },
    { node: sign(), x: 1.28, z: 0.2, turn: -0.5 },
    { node: sign(), x: -1.3, z: -0.4, turn: 0.6 },
    { node: flag(), x: 1.22, z: 0.68, turn: 0.3 },
    { node: flag(), x: -1.26, z: 0.42, turn: 1.1 },
    { node: flag(), x: 0.45, z: -1.3, turn: 0.2 },
    { node: bush(), x: -0.5, z: -1.32, turn: 0 },
    { node: bush(), x: 0.9, z: -1.3, turn: 1 },
    { node: rock(0.42), x: 1.15, z: 1.0, turn: 0 },
    { node: rock(0.28), x: 0.86, z: 1.22, turn: 1 },
    { node: rock(0.3), x: -1.38, z: 0.05, turn: 2 },
  ];
  scene.add(...props.map(({ node }) => node));
  // Bare earth under the squares, so the gaps between them and the cut-out ones read as ground.
  const EARTH = "rgb(134,108,74)";
  const ground = new Mesh(new PlaneGeometry(1, 1), lambert(EARTH));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.02;
  scene.add(ground);

  // ---- squares, numbers, mines -----------------------------------------------------------------------------------
  const tiles = new InstancedMesh(new CylinderGeometry(0.4 * Math.SQRT2, 0.47 * Math.SQRT2, TALL, 4).rotateY(Math.PI / 4), new MeshLambertMaterial({ flatShading: true }), MOST);
  tiles.frustumCulled = false;
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = faceCanvas.height = FACE_PIXELS;
  const faceTexture = new CanvasTexture(faceCanvas);
  faceTexture.colorSpace = SRGBColorSpace;
  const faces = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  faces.rotation.x = -Math.PI / 2;
  faces.position.y = FACE_Y;
  // A mine in four pieces, each one instanced mesh for all the mines of the board.
  const pieces = [
    { mesh: new InstancedMesh(new SphereGeometry(0.3, 14, 10), lambert("rgb(44,48,62)"), MOST_MINES), at: new Vector3(0, 0, 0) },
    { mesh: new InstancedMesh(new CylinderGeometry(0.09, 0.11, 0.12, 8), lambert("rgb(120,128,146)"), MOST_MINES), at: new Vector3(0, 0.31, 0) },
    { mesh: new InstancedMesh(new SphereGeometry(0.07, 6, 5), new MeshBasicMaterial({ color: "rgb(255,150,30)" }), MOST_MINES), at: new Vector3(0.05, 0.42, 0) },
    { mesh: new InstancedMesh(new SphereGeometry(0.07, 6, 5), new MeshBasicMaterial({ color: "rgb(236,240,250)" }), MOST_MINES), at: new Vector3(-0.12, 0.16, 0.2) },
  ];
  for (const { mesh } of pieces) mesh.frustumCulled = false;
  const ring = new Mesh(new TorusGeometry(0.64, 0.05, 4, 4), new MeshBasicMaterial({ color: GOLD }));
  ring.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  ring.visible = false;
  const dust = specks(28, 0.14, ["rgb(214,196,160)", "rgb(170,150,116)"]);
  const confetti = specks(180, 0.2, ["rgb(255,210,31)", "rgb(255,93,115)", "rgb(61,220,151)", "rgb(74,163,255)", "rgb(255,255,255)"]);
  scene.add(tiles, faces, ...pieces.map(({ mesh }) => mesh), ring, dust, confetti);

  // ---- drawing only while something moves ---------------------------------------------------------------------
  const moves = new Set<(now: number, elapsed: number) => boolean>();
  let frame = 0;
  let last = 0;
  let slow = 0;
  let dead = false;
  /** Hidden until the first picture of a board is there, so the flat board stays up while the shaders are made. */
  let shownYet = false;
  const tick = (now: number) => {
    frame = 0;
    if (dead) return;
    const elapsed = last ? now - last : 16;
    last = now;
    for (const move of moves) if (move(now, elapsed)) moves.delete(move);
    renderer.render(scene, camera);
    if (!shownYet && side) {
      shownYet = true;
      canvas.style.visibility = "visible";
      onShown();
    }
    // For the trial scripts: what one frame costs.
    if (import.meta.env.DEV) Object.assign(window, { __digInfo: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, at: where } });
    if (moves.size === 0) {
      last = 0;
      return;
    }
    slow = elapsed > SLOW_FRAME_MS ? slow + 1 : Math.max(0, slow - 1);
    if (slow >= SLOW_FRAMES) return onLost();
    draw();
  };
  const draw = () => {
    if (!frame && !dead) frame = requestAnimationFrame(tick);
  };

  let side = 0;
  /** For the trial scripts: where on the screen the middle of a square is. */
  const where = (cell: number) => {
    const box = canvas.getBoundingClientRect();
    const point = new Vector3((cell % side) + 0.5 - side / 2, TALL, Math.floor(cell / side) + 0.5 - side / 2).project(camera);
    return [box.left + ((point.x + 1) / 2) * box.width, box.top + ((1 - point.y) / 2) * box.height];
  };
  const fit = () => {
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // As close as shows the whole board with its shore: the height decides on a wide screen, the width on a narrow one.
    const reach = ((side || 8) * 0.5 + 2.1) / Math.tan((FOV * Math.PI) / 360);
    const distance = Math.max(reach * 1.02, (reach / camera.aspect) * 1.08);
    camera.position.set(0, distance * 0.86, distance * 0.52);
    camera.lookAt(0, 0, 0.4);
    camera.updateProjectionMatrix();
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(parent);

  const onContextLost = (event: Event) => {
    event.preventDefault();
    if (!dead) onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // ---- what is on the board ---------------------------------------------------------------------------------------
  let view: DigData | null = null;
  let cursor = -1;
  let held = -1;
  /** The squares as drawn: the view, or the view with the mine in hand put where the cursor is. */
  let shown: readonly number[] = [];
  /** The square whose mine floats: the one in hand, where the cursor would put it. */
  let lifted = -1;

  const spot = (cell: number, into = new Vector3()) => into.set((cell % side) + 0.5 - side / 2, 0, Math.floor(cell / side) + 0.5 - side / 2);
  const dummy = new Object3D();
  const [plain, right, wrong, steel, earth, mixed] = [new Color(PLAIN), new Color(RIGHT), new Color(WRONG), new Color(STEEL), new Color(EARTH), new Color()];
  /** How far each square has risen, 0 to 1, and how long it still waits before it starts. */
  const height = new Float32Array(MOST).fill(1);
  const wait = new Float32Array(MOST);
  /** When the mine of a square started to hop; 0 for no hop. */
  const hopAt = new Float64Array(MOST);

  const placeTile = (cell: number) => {
    const value = shown[cell];
    const up = value === HOLE ? 0 : height[cell];
    const count = value === FREE ? around(shown, side, cell) : 0;
    spot(cell, dummy.position);
    dummy.position.y = (TALL * up) / 2;
    dummy.scale.set(up > 0 ? 1 : 0, Math.max(0.001, up), up > 0 ? 1 : 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    tiles.setMatrixAt(cell, dummy.matrix);
    tiles.setColorAt(cell, mixed.copy(earth).lerp(value === LOCKED ? steel : count === 1 ? right : count > 1 ? wrong : plain, up));
  };

  const placeMines = (now: number) => {
    let count = 0;
    let hopping = false;
    shown.forEach((value, cell) => {
      if (!isMine(value) || count >= MOST_MINES) return;
      const since = hopAt[cell] ? (now - hopAt[cell]) / HOP_MS : 1;
      if (since < 1) hopping = true;
      else hopAt[cell] = 0;
      const base = spot(cell).setY(MINE_Y * height[cell] + (cell === lifted ? LIFT : 0) + (since < 1 ? Math.sin(Math.PI * Math.max(0, since)) * 0.4 : 0));
      for (const { mesh, at } of pieces) {
        dummy.position.copy(base).add(at);
        dummy.scale.setScalar(height[cell] > 0.5 ? 1 : 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(count, dummy.matrix);
      }
      count += 1;
    });
    for (const { mesh } of pieces) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    return hopping;
  };

  /** Squares rise, mines hop: runs until all of it has settled. */
  const settle = (now: number, elapsed: number) => {
    let rising = false;
    for (let cell = 0; cell < side * side; cell++) {
      if (height[cell] >= 1) continue;
      rising = true;
      if (wait[cell] > 0) wait[cell] -= elapsed;
      else height[cell] = Math.min(1, height[cell] + elapsed / RISE_MS);
      placeTile(cell);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    return !placeMines(now) && !rising;
  };

  /** Everything that follows from the view, the mine in hand and the cursor. */
  const paint = () => {
    if (!view) return;
    shown = preview(view.cells, held, cursor);
    lifted = held < 0 ? -1 : shown === view.cells ? held : cursor;
    const pen = faceCanvas.getContext("2d");
    if (!pen) return;
    const size = FACE_PIXELS / side;
    const { hint } = view;
    pen.clearRect(0, 0, FACE_PIXELS, FACE_PIXELS);
    shown.forEach((value, cell) => {
      placeTile(cell);
      if (value === HOLE) return;
      const [cx, cy] = [((cell % side) + 0.5) * size, (Math.floor(cell / side) + 0.5) * size];
      if (hint && held < 0 && (cell === hint[0] || cell === hint[1])) drawHint(pen, cell === hint[1], cx, cy, size);
      if (value === LOCKED) drawLock(pen, cx, cy, size);
      else if (value === FREE) drawNumber(pen, around(shown, side, cell), cx, cy, size);
    });
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    faceTexture.needsUpdate = true;
    ring.visible = cursor >= 0 && cursor < side * side && view.cells[cursor] !== HOLE;
    if (ring.visible) spot(cursor, ring.position).setY(TALL + 0.06);
    moves.add(settle);
    draw();
  };

  /** A new board: the island grows with it, and the squares rise from one corner to the other. */
  const lay = (next: DigData) => {
    side = next.side;
    tiles.count = side * side;
    faces.scale.set(side, side, 1);
    const grass = side * 0.72 + 2.4;
    land.scale.set(grass, 1, grass);
    const half = side / 2 + 0.2;
    props.forEach(({ node, x, z, turn }) => {
      node.position.x = x * (half + 0.9);
      node.position.z = z * (half + 0.9);
      node.rotation.y = turn;
    });
    ground.scale.set(side + 0.5, side + 0.5, 1);
    for (let cell = 0; cell < side * side; cell++) {
      height[cell] = quick ? 1 : 0;
      wait[cell] = ((cell % side) + Math.floor(cell / side)) * RISE_STEP_MS;
      hopAt[cell] = 0;
    }
    fit();
  };

  /** Dust flies where a mine is put down. */
  const puff = (cell: number) => {
    if (quick) return;
    const at = spot(cell);
    const throws = Array.from({ length: 28 }, () => new Vector3(Math.random() - 0.5, 0.6 + Math.random(), Math.random() - 0.5).multiplyScalar(2.2));
    const grains = dust.geometry.getAttribute("position") as BufferAttribute;
    let start = 0;
    dust.visible = true;
    moves.add((now) => {
      start ||= now;
      const done = Math.min(1, (now - start) / PUFF_MS);
      const seconds = (now - start) / 1000;
      throws.forEach((speed, index) => grains.setXYZ(index, at.x + speed.x * seconds, Math.max(TALL, TALL + 0.1 + speed.y * seconds - 4.5 * seconds * seconds), at.z + speed.z * seconds));
      grains.needsUpdate = true;
      (dust.material as PointsMaterial).opacity = 1 - done;
      if (done >= 1) dust.visible = false;
      return done >= 1;
    });
  };

  /** Coloured paper over a board where every number is 1, and every mine hops, one after the other. */
  const cheer = () => {
    if (quick) return;
    const start = performance.now();
    shown.forEach((value, cell) => {
      if (isMine(value)) hopAt[cell] = start + ((cell % side) + Math.floor(cell / side)) * 40;
    });
    const paper = confetti.geometry.getAttribute("position") as BufferAttribute;
    const starts = Array.from({ length: paper.count }, () => new Vector3((Math.random() - 0.5) * (side + 4), 4 + Math.random() * 5, (Math.random() - 0.5) * (side + 2)));
    let began = 0;
    confetti.visible = true;
    moves.add((now) => {
      began ||= now;
      const done = Math.min(1, (now - began) / CONFETTI_MS);
      starts.forEach((from, index) => paper.setXYZ(index, from.x + Math.sin(done * 9 + index) * 0.5, from.y * (1 - done) + 0.2, from.z));
      paper.needsUpdate = true;
      (confetti.material as PointsMaterial).opacity = done < 0.8 ? 1 : (1 - done) * 5;
      if (done >= 1) confetti.visible = false;
      return done >= 1;
    });
  };

  // ---- the mouse -------------------------------------------------------------------------------------------------
  const ray = new Raycaster();
  const top = new Plane(new Vector3(0, 1, 0), -TALL);
  const hit = new Vector3();
  const cellAt = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    if (!side || !view || !ray.ray.intersectPlane(top, hit)) return -1;
    const [x, y] = [Math.floor(hit.x + side / 2), Math.floor(hit.z + side / 2)];
    return x < 0 || y < 0 || x >= side || y >= side || view.cells[y * side + x] === HOLE ? -1 : y * side + x;
  };
  const pick = (back: boolean) => (event: MouseEvent) => {
    event.preventDefault();
    const cell = cellAt(event);
    if (cell >= 0 || back) events.onPick(cell, back);
  };
  canvas.addEventListener("click", pick(false));
  canvas.addEventListener("contextmenu", pick(true));
  canvas.addEventListener("mousemove", (event) => events.onHover(cellAt(event)));
  canvas.addEventListener("mouseleave", () => events.onHover(-1));

  return {
    kind: "3d",
    setView: (next, inHand) => {
      if (dead) return;
      const fresh = !view || view.level !== next.level || view.side !== next.side;
      const before = fresh ? null : view;
      view = next;
      held = inHand;
      if (fresh) lay(next);
      paint();
      if (before) {
        next.cells.forEach((value, cell) => {
          if (!isMine(value) || isMine(before.cells[cell])) return;
          if (!quick) hopAt[cell] = performance.now();
          puff(cell);
        });
        if (!before.done && next.done) cheer();
      }
    },
    setCursor: (cell) => {
      if (dead || cell === cursor) return;
      cursor = cell;
      paint();
    },
    destroy: () => {
      dead = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      moves.clear();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      free(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
