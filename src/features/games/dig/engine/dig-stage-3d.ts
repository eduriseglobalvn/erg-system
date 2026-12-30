// The minefield in 3D: low-poly pieces built in code, lit without shadows, and drawn only while something moves.
// Made for school computers with 4 GB and integrated graphics: the squares are one instanced mesh, the found mines five,
// the other runners two, the numbers one texture; a few dozen draw calls in all. Everything it creates is freed by destroy().
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, Plane,
  PlaneGeometry, Points, PointsMaterial, Raycaster, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
  type Material,
} from "three";

import { GOLD, ME, TINTS, drawNumber, tone } from "@/features/games/dig/engine/dig-draw";
import type { DigEvents, DigMark, DigStage } from "@/features/games/dig/engine/dig-stage";
import { HIDDEN, MINE, isCamp, isNext } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

/** The largest field: 9 squares wide, 17 long. */
const MOST = 9 * 17;
const MOST_MINES = 64;
const MOST_RUNNERS = 60;
const MAX_PIXEL_RATIO = 1.5;
/** The numbers of the whole field are painted on one canvas, this many pixels a square. */
const FACE_PX = 56;
const FACE_WIDE = 512;
const FACE_HIGH = 1024;
const FOV = 40;
/** How high a square stands: grass nobody has walked on, and everything that is known. */
const HIGH = 0.34;
const LOW = 0.12;
const HOP_MS = 130;
const FLY_MS = 760;
const BLAST_MS = 700;
const SWEEP_MS = 650;
const CONFETTI_MS = 2200;
/** Frames slower than this, many in a row, send the game to the flat field. */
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

/** The runner: boots, a shirt in the given colour, a head and a yellow helmet. Stands on y = 0, faces +z. */
function runner(shirt: string) {
  const group = new Group();
  const legs = new Mesh(new CylinderGeometry(0.13, 0.15, 0.22, 8), lambert("rgb(60,64,80)"));
  legs.position.y = 0.11;
  const chest = new Mesh(new CylinderGeometry(0.2, 0.17, 0.3, 8), lambert(shirt));
  chest.position.y = 0.36;
  const head = new Mesh(new SphereGeometry(0.17, 10, 8), lambert("rgb(250,214,180)"));
  head.position.y = 0.64;
  const helmet = new Mesh(new SphereGeometry(0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert("rgb(255,204,40)"));
  helmet.position.y = 0.67;
  const pack = new Mesh(new BoxGeometry(0.24, 0.24, 0.12), lambert("rgb(150,96,52)"));
  pack.position.set(0, 0.38, -0.2);
  group.add(legs, chest, head, helmet, pack);
  return group;
}

/** The treasure chest; `lid` turns around its back edge. */
function chest() {
  const group = new Group();
  const box = new Mesh(new BoxGeometry(1.5, 0.7, 0.9), lambert("rgb(150,92,44)"));
  box.position.y = 0.35;
  const band = new Mesh(new BoxGeometry(1.54, 0.12, 0.94), lambert(GOLD));
  band.position.y = 0.62;
  const lid = new Group();
  const cover = new Mesh(new BoxGeometry(1.5, 0.3, 0.9), lambert("rgb(176,110,52)"));
  cover.position.set(0, 0.15, 0.45);
  const lock = new Mesh(new BoxGeometry(0.2, 0.3, 0.08), lambert(GOLD));
  lock.position.set(0, 0.02, 0.92);
  lid.add(cover, lock);
  lid.position.set(0, 0.7, -0.45);
  // The gold inside, seen once the lid is up.
  const glow = new Mesh(new BoxGeometry(1.3, 0.1, 0.7), new MeshBasicMaterial({ color: "rgb(255,226,90)" }));
  glow.position.y = 0.68;
  glow.visible = false;
  group.add(box, band, lid, glow, shade(1.3));
  return { group, lid, glow };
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
  const camera = new PerspectiveCamera(FOV, 1, 1, 140);
  scene.add(new HemisphereLight("rgb(234,248,255)", "rgb(170,214,150)", 1.7));
  const sun = new DirectionalLight("rgb(255,244,214)", 1.6);
  sun.position.set(4, 8, 3);
  scene.add(sun);

  // ---- the land: a meadow in the sea, bare earth under the squares, the chest at the far end -----------------------
  const sea = new Mesh(new CircleGeometry(110, 24), new MeshBasicMaterial({ color: "rgb(40,160,204)" }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.5;
  const beach = new Mesh(new BoxGeometry(1, 0.3, 1), lambert("rgb(238,214,160)"));
  beach.position.y = -0.36;
  const meadow = new Mesh(new BoxGeometry(1, 0.5, 1), lambert("rgb(132,204,104)"));
  meadow.position.y = -0.25;
  const earth = new Mesh(new PlaneGeometry(1, 1), lambert("rgb(134,108,74)"));
  earth.rotation.x = -Math.PI / 2;
  earth.position.y = 0.02;
  const prize = chest();
  scene.add(sea, beach, meadow, earth, prize.group);
  // What stands beside the field: which side, how far along it (0 the shore, 1 the chest), how far out.
  const props: { node: Object3D; side: number; along: number; out: number }[] = [
    { node: tree(), side: -1, along: 0.12, out: 1.7 },
    { node: tree(), side: 1, along: 0.3, out: 2.1 },
    { node: tree(), side: -1, along: 0.62, out: 2.0 },
    { node: tree(), side: 1, along: 0.86, out: 1.7 },
    { node: sign(), side: 1, along: 0.04, out: 1.2 },
    { node: sign(), side: -1, along: 0.4, out: 1.2 },
    { node: flag(), side: -1, along: 1.02, out: 0.4 },
    { node: flag(), side: 1, along: 1.02, out: 0.4 },
    { node: bush(), side: 1, along: 0.56, out: 1.5 },
    { node: bush(), side: -1, along: 0.84, out: 1.4 },
    { node: rock(0.4), side: -1, along: 0.26, out: 1.4 },
    { node: rock(0.3), side: 1, along: 0.7, out: 1.3 },
  ];
  scene.add(...props.map(({ node }) => node));

  // ---- squares, numbers, found mines, runners ----------------------------------------------------------------------
  const tiles = new InstancedMesh(new BoxGeometry(0.94, 1, 0.94).translate(0, 0.5, 0), new MeshLambertMaterial({ flatShading: true }), MOST);
  tiles.frustumCulled = false;
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = FACE_WIDE;
  faceCanvas.height = FACE_HIGH;
  const faceTexture = new CanvasTexture(faceCanvas);
  faceTexture.colorSpace = SRGBColorSpace;
  const faces = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  faces.rotation.x = -Math.PI / 2;
  faces.position.y = LOW + 0.012;
  // A found mine in five pieces, each one instanced mesh for all of them: ball, cap, spark, pole and flag.
  const pieces = [
    { mesh: new InstancedMesh(new SphereGeometry(0.26, 12, 8), lambert("rgb(44,48,62)"), MOST_MINES), at: new Vector3(0, 0.2, 0) },
    { mesh: new InstancedMesh(new CylinderGeometry(0.08, 0.1, 0.1, 8), lambert("rgb(120,128,146)"), MOST_MINES), at: new Vector3(0, 0.47, 0) },
    { mesh: new InstancedMesh(new SphereGeometry(0.06, 6, 5), new MeshBasicMaterial({ color: "rgb(236,240,250)" }), MOST_MINES), at: new Vector3(-0.1, 0.32, 0.18) },
    { mesh: new InstancedMesh(new CylinderGeometry(0.025, 0.025, 0.9, 5), lambert("rgb(250,250,250)"), MOST_MINES), at: new Vector3(0.28, 0.45, -0.2) },
    { mesh: new InstancedMesh(new ConeGeometry(0.16, 0.34, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.2), faceted("rgb(232,52,48)"), MOST_MINES), at: new Vector3(0.46, 0.76, -0.2) },
  ];
  const bodies = new InstancedMesh(new CylinderGeometry(0.17, 0.15, 0.42, 8).translate(0, 0.21, 0), new MeshLambertMaterial(), MOST_RUNNERS);
  const heads = new InstancedMesh(new SphereGeometry(0.15, 8, 6).translate(0, 0.55, 0), lambert("rgb(250,214,180)"), MOST_RUNNERS);
  for (const mesh of [...pieces.map((piece) => piece.mesh), bodies, heads]) {
    mesh.frustumCulled = false;
    mesh.count = 0;
  }
  const hero = runner(ME);
  hero.scale.setScalar(1.25);
  const heroShade = shade(0.32);
  const ring = new Mesh(new TorusGeometry(1, 0.05, 4, 32), new MeshBasicMaterial({ color: "rgb(120,240,255)", transparent: true, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  const fire = new Mesh(new SphereGeometry(0.5, 10, 8), new MeshBasicMaterial({ color: "rgb(255,170,40)", transparent: true, depthWrite: false }));
  fire.visible = false;
  const bits = specks(48, 0.24, ["rgb(255,200,60)", "rgb(255,110,40)", "rgb(90,80,70)", "rgb(255,240,200)"]);
  const confetti = specks(180, 0.2, ["rgb(255,210,31)", "rgb(255,93,115)", "rgb(61,220,151)", "rgb(74,163,255)", "rgb(255,255,255)"]);
  scene.add(tiles, faces, ...pieces.map(({ mesh }) => mesh), bodies, heads, heroShade, hero, ring, fire, bits, confetti);

  // ---- drawing only while something moves --------------------------------------------------------------------------
  const moves = new Set<(now: number, elapsed: number) => boolean>();
  let frame = 0;
  let last = 0;
  let slow = 0;
  let dead = false;
  /** Hidden until the first picture of a field is there, so the flat field stays up while the shaders are made. */
  let shownYet = false;
  let view: DigData | null = null;
  const tick = (now: number) => {
    frame = 0;
    if (dead) return;
    const elapsed = last ? now - last : 16;
    last = now;
    for (const move of moves) if (move(now, elapsed)) moves.delete(move);
    renderer.render(scene, camera);
    if (!shownYet && view) {
      shownYet = true;
      canvas.style.visibility = "visible";
      onShown();
    }
    // For the trial scripts: what one frame costs, and where a square is on the screen.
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

  let [cols, rows] = [1, 1];
  const spot = (cell: number, into = new Vector3()) => into.set((cell % cols) + 0.5 - cols / 2, LOW, Math.floor(cell / cols) + 0.5 - rows / 2);
  const where = (cell: number) => {
    const box = canvas.getBoundingClientRect();
    const point = spot(cell).project(camera);
    return [box.left + ((point.x + 1) / 2) * box.width, box.top + ((1 - point.y) / 2) * box.height];
  };

  // ---- the camera walks behind the runner --------------------------------------------------------------------------
  /** The point on the ground the camera keeps in view. */
  const eye = new Vector3();
  let back = 1;
  let shakeUntil = 0;
  let heroMove: ((now: number, elapsed: number) => boolean) | null = null;
  const aim = (now: number) => {
    const shake = now < shakeUntil ? 0.3 : 0;
    camera.position.set(eye.x + (Math.random() - 0.5) * shake, 7.8 * back + (Math.random() - 0.5) * shake, eye.z + 6.4 * back);
    // Looking ahead of the runner: the way to go fills the picture, and the runner stands clear of the button at the bottom.
    camera.lookAt(eye.x, 0, eye.z - 1.6);
  };
  const follow = (now: number, elapsed: number) => {
    const pull = quick ? 1 : 1 - Math.exp(-elapsed / 170);
    const [toX, toZ] = [hero.position.x * 0.55, hero.position.z];
    eye.x += (toX - eye.x) * pull;
    eye.z += (toZ - eye.z) * pull;
    aim(now);
    heroShade.position.set(hero.position.x, LOW + 0.014, hero.position.z);
    return now >= shakeUntil && !heroMove && Math.abs(toX - eye.x) < 0.004 && Math.abs(toZ - eye.z) < 0.004;
  };
  const fit = () => {
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Further back on a narrow screen and for a wide field, so the whole width of the field stays in the picture.
    back = Math.max(1, 1.55 / camera.aspect, (cols + 4) / 12 / Math.min(1.9, camera.aspect) * 1.8);
    camera.updateProjectionMatrix();
    moves.add(follow);
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(parent);

  const onContextLost = (event: Event) => {
    event.preventDefault();
    if (!dead) onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // ---- what is on the field ----------------------------------------------------------------------------------------
  const dummy = new Object3D();
  const paints = new Map<string, Color>();
  const paint = (name: string) => paints.get(name) ?? paints.set(name, new Color(name)).get(name)!;
  const [mixed, white] = [new Color(), new Color("rgb(255,255,255)")];
  /** How high each square stands now, and how high it should. */
  const height = new Float32Array(MOST).fill(HIGH);
  const want = new Float32Array(MOST).fill(HIGH);

  const placeTile = (cell: number) => {
    spot(cell, dummy.position).setY(0);
    dummy.scale.set(1, height[cell], 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    tiles.setMatrixAt(cell, dummy.matrix);
  };
  /** Squares sink to the ground as they become known. */
  const settle = (_now: number, elapsed: number) => {
    let moving = false;
    for (let cell = 0; cell < cols * rows; cell++) {
      const gap = want[cell] - height[cell];
      if (gap === 0) continue;
      height[cell] = quick || Math.abs(gap) < 0.004 ? want[cell] : height[cell] + gap * Math.min(1, elapsed / 90);
      placeTile(cell);
      moving ||= height[cell] !== want[cell];
    }
    tiles.instanceMatrix.needsUpdate = true;
    return !moving;
  };

  /** Everything that follows from the view: colours and heights of the squares, the numbers, the found mines. */
  const show = () => {
    if (!view) return;
    const now = view;
    const pen = faceCanvas.getContext("2d");
    pen?.clearRect(0, 0, FACE_WIDE, FACE_HIGH);
    let mines = 0;
    now.cells.forEach((value, cell) => {
      const row = Math.floor(cell / cols);
      want[cell] = value === HIDDEN && !isCamp(now, row) ? HIGH : LOW;
      // The squares a step can go to are lighter: that is where the arrow keys lead.
      const near = !now.done && isNext(now, cell) && value !== MINE;
      tiles.setColorAt(cell, mixed.copy(paint(tone(now, cell))).lerp(white, near ? 0.38 : 0));
      if (value === MINE && mines < MOST_MINES) {
        for (const { mesh, at } of pieces) {
          spot(cell, dummy.position).add(at);
          dummy.scale.setScalar(1);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          mesh.setMatrixAt(mines, dummy.matrix);
        }
        mines += 1;
      } else if (pen && value > 0) drawNumber(pen, value, ((cell % cols) + 0.5) * FACE_PX, (row + 0.5) * FACE_PX, FACE_PX);
    });
    for (const { mesh } of pieces) {
      mesh.count = mines;
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    faceTexture.needsUpdate = true;
    moves.add(settle);
    draw();
  };

  /** A new field: the land, the chest and the things beside it take its size, and the runner stands on the shore. */
  const lay = (next: DigData) => {
    cols = next.cols;
    rows = next.rows;
    tiles.count = cols * rows;
    for (let cell = 0; cell < cols * rows; cell++) {
      height[cell] = next.cells[cell] === HIDDEN && !isCamp(next, Math.floor(cell / cols)) ? HIGH : LOW;
      want[cell] = height[cell];
      placeTile(cell);
    }
    tiles.instanceMatrix.needsUpdate = true;
    faces.scale.set(cols, rows, 1);
    const [u, v] = [(cols * FACE_PX) / FACE_WIDE, (rows * FACE_PX) / FACE_HIGH];
    faceTexture.repeat.set(u, v);
    faceTexture.offset.set(0, 1 - v);
    earth.scale.set(cols + 0.3, rows + 0.3, 1);
    meadow.scale.set(cols + 9, 1, rows + 12);
    meadow.position.z = -1.5;
    beach.scale.set(cols + 10.4, 1, rows + 13.4);
    beach.position.z = -1.5;
    prize.group.position.set(0, 0, -rows / 2 - 1.1);
    prize.lid.rotation.x = 0;
    prize.glow.visible = false;
    props.forEach(({ node, side, along, out }, index) => {
      node.position.set(side * (cols / 2 + out), 0, rows / 2 - along * rows);
      node.rotation.y = index * 1.7;
    });
    if (heroMove) moves.delete(heroMove);
    heroMove = null;
    spot(next.at, hero.position);
    hero.rotation.set(0, Math.PI, 0);
    eye.set(hero.position.x * 0.55, 0, hero.position.z);
    confetti.visible = false;
    fit();
  };

  const act = (move: (now: number, elapsed: number) => boolean) => {
    if (heroMove) moves.delete(heroMove);
    heroMove = move;
    moves.add(move);
    moves.add(follow);
    draw();
  };
  const face = (to: Vector3) => {
    if (to.x !== hero.position.x || to.z !== hero.position.z) hero.rotation.y = Math.atan2(to.x - hero.position.x, to.z - hero.position.z);
  };
  /** One step: a small jump to the next square. */
  const hop = (cell: number) => {
    const [from, to] = [hero.position.clone(), spot(cell)];
    face(to);
    hero.rotation.x = 0;
    if (quick) {
      hero.position.copy(to);
      return act(() => !(heroMove = null));
    }
    let start = 0;
    act((now) => {
      start ||= now;
      const done = Math.min(1, (now - start) / HOP_MS);
      hero.position.lerpVectors(from, to, done).setY(LOW + Math.sin(Math.PI * done) * 0.28);
      if (done >= 1) heroMove = null;
      return done >= 1;
    });
  };

  /** A mine goes off: fire and bits where it lay, the picture shakes, and the runner flies back to the camp. */
  const boom = (mine: number, camp: number) => {
    const [from, at, to] = [hero.position.clone(), spot(mine), spot(camp)];
    face(at);
    if (quick) {
      hero.position.copy(to);
      return act(() => !(heroMove = null));
    }
    const throws = Array.from({ length: 48 }, () => new Vector3(Math.random() - 0.5, 0.5 + Math.random(), Math.random() - 0.5).multiplyScalar(5));
    const grains = bits.geometry.getAttribute("position") as BufferAttribute;
    let start = 0;
    let burst = 0;
    act((now) => {
      start ||= now;
      const since = now - start;
      if (since < HOP_MS) {
        hero.position.lerpVectors(from, at, since / HOP_MS).setY(LOW + Math.sin((Math.PI * since) / HOP_MS) * 0.2);
        return false;
      }
      if (!burst) {
        burst = now;
        shakeUntil = now + 380;
        bits.visible = fire.visible = true;
        fire.position.copy(at).setY(0.4);
      }
      const blast = Math.min(1, (now - burst) / BLAST_MS);
      const seconds = (now - burst) / 1000;
      throws.forEach((speed, index) => grains.setXYZ(index, at.x + speed.x * seconds, Math.max(0.05, 0.3 + speed.y * seconds - 7 * seconds * seconds), at.z + speed.z * seconds));
      grains.needsUpdate = true;
      (bits.material as PointsMaterial).opacity = 1 - blast;
      fire.scale.setScalar(1 + blast * 5);
      (fire.material as MeshBasicMaterial).opacity = Math.max(0, 0.9 - blast * 2.4);
      const flight = Math.min(1, (now - burst) / FLY_MS);
      hero.position.lerpVectors(at, to, flight).setY(LOW + Math.sin(Math.PI * flight) * 2.6);
      hero.rotation.x = flight < 1 ? flight * Math.PI * 4 : 0;
      if (blast < 1 || flight < 1) return false;
      bits.visible = fire.visible = false;
      hero.rotation.set(0, Math.PI, 0);
      heroMove = null;
      return true;
    });
  };

  /** The scan: a ring of light runs out from the runner over the squares it shows. */
  const sweep = () => {
    if (quick) return;
    let start = 0;
    ring.visible = true;
    ring.position.copy(hero.position).setY(HIGH + 0.08);
    moves.add((now) => {
      start ||= now;
      const done = Math.min(1, (now - start) / SWEEP_MS);
      ring.scale.setScalar(0.3 + done * 3.2);
      (ring.material as MeshBasicMaterial).opacity = 1 - done;
      if (done >= 1) ring.visible = false;
      return done >= 1;
    });
    draw();
  };

  /** The chest opens and coloured paper rains over the far end of the field. */
  const cheer = () => {
    prize.lid.rotation.x = -1.9;
    prize.glow.visible = true;
    if (quick) return draw();
    const paper = confetti.geometry.getAttribute("position") as BufferAttribute;
    const starts = Array.from({ length: paper.count }, () => new Vector3((Math.random() - 0.5) * (cols + 3), 3 + Math.random() * 5, -rows / 2 - 1 + (Math.random() - 0.3) * 5));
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
    draw();
  };

  // ---- the other runners: where they stand now, and where they are going -------------------------------------------
  let crowd: readonly DigMark[] = [];
  const standing: Vector3[] = [];
  const stand = (mark: DigMark) => spot(mark.at).add(new Vector3(((mark.tint % 3) - 1) * 0.24, 0, ((Math.floor(mark.tint / 3) % 3) - 1) * 0.24 - 0.05));
  const drift = (_now: number, elapsed: number) => {
    let moving = false;
    crowd.slice(0, MOST_RUNNERS).forEach((mark, index) => {
      const to = stand(mark);
      const at = standing[index];
      if (quick || at.distanceToSquared(to) < 0.0004) at.copy(to);
      else {
        at.lerp(to, Math.min(1, elapsed / 110));
        moving = true;
      }
      dummy.position.copy(at);
      dummy.scale.setScalar(0.9);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bodies.setMatrixAt(index, dummy.matrix);
      heads.setMatrixAt(index, dummy.matrix);
    });
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    return !moving;
  };

  // ---- the mouse ---------------------------------------------------------------------------------------------------
  const ray = new Raycaster();
  const top = new Plane(new Vector3(0, 1, 0), -LOW);
  const hit = new Vector3();
  const onClick = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    if (!view || !ray.ray.intersectPlane(top, hit)) return;
    const [x, y] = [Math.floor(hit.x + cols / 2), Math.floor(hit.z + rows / 2)];
    if (x >= 0 && y >= 0 && x < cols && y < rows) events.onStep(y * cols + x);
  };
  canvas.addEventListener("click", onClick);

  return {
    kind: "3d",
    setView: (next) => {
      if (dead) return;
      const before = view && view.level === next.level && view.cols === next.cols && view.rows === next.rows ? view : null;
      view = next;
      if (!before) lay(next);
      show();
      if (!before) return;
      if (next.blasts > before.blasts) boom(next.blast, next.at);
      else if (next.at !== before.at) hop(next.at);
      if (next.used > before.used) sweep();
      if (next.done && !before.done) cheer();
    },
    setCrowd: (marks) => {
      if (dead) return;
      // Somebody came or left: everybody stands where they are, without sliding across the field.
      if (marks.length !== crowd.length) {
        standing.length = 0;
        marks.forEach((mark) => standing.push(stand(mark)));
      }
      crowd = marks;
      const count = Math.min(marks.length, MOST_RUNNERS);
      bodies.count = heads.count = count;
      for (let index = 0; index < count; index++) bodies.setColorAt(index, paint(TINTS[marks[index].tint % TINTS.length]));
      if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
      moves.add(drift);
      draw();
    },
    destroy: () => {
      dead = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      moves.clear();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("click", onClick);
      free(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
