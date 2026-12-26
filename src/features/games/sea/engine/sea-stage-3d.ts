// The seas in 3D: two blocks of water with ships built in code, lit without shadows, a few dozen draw calls.
// Made for school computers with 4 GB and integrated graphics; everything it creates is freed by destroy().
import {
  BoxGeometry, type BufferGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshPhongMaterial, Object3D, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";

import { SHIPS } from "@/features/games/sea/engine/sea-fleet";
import type { LevelLook } from "@/features/games/sea/engine/sea-levels";
import { puffs } from "@/features/games/sea/engine/sea-puffs";
import { chestShape, rockShape } from "@/features/games/sea/engine/sea-rocks";
import { fuse, shipShape, tinted } from "@/features/games/sea/engine/sea-ships";
import type { SeaScene, SeaStage, SeaStageEvents } from "@/features/games/sea/engine/sea-stage";
import { CHEST, HIT, ROCK, isSunk, newShots, newlySunk, type SeaBoard, type Shot } from "@/features/games/sea/engine/sea-view";
import { RIM, seaBlock, swell, waveTexture } from "@/features/games/sea/engine/sea-water";
import { weather } from "@/features/games/sea/engine/sea-weather";

const MAX_PIXEL_RATIO = 1.5;
const FOV = 30;
/** From where the seas are seen. */
const EYE = new Vector3(0, 0.79, 0.61).normalize();
const GAP = 0.55;
/** Pixels the page keeps for itself above and below the seas; the dock is taller. */
const ROOM = { top: 112, bottom: 118, dock: 214 };
const FLY_MS = 760;
const SINK_MS = 1300;
const STAGGER_MS = 220;
const RISE_MS = 420;
const DROP_MS = 260;
const CAMERA_MS = 900;
const ARC = 4.2;
/** Nothing but the water moves: half the frames are enough. */
const IDLE_FRAME_MS = 30;
const WATCH_MS = 3000;
const SLOW_FPS = 18;
/** A question card opening stops the page for up to a second, also on a fast computer: one hiccup counts for this much. */
const HICCUP_MS = 250;
const PICTURE = { width: 420, height: 170 };

const FIRE = [
  { color: "hsl(48, 100%, 66%)", speed: 2.2, up: 2.6, life: 0.45, from: 0.2, to: 0.06, heavy: 0.3 },
  { color: "hsl(24, 100%, 54%)", speed: 1.7, up: 2.3, life: 0.65, from: 0.26, to: 0.1, heavy: 0.2 },
  { color: "hsl(220, 8%, 26%)", speed: 0.8, up: 2.1, life: 1.3, from: 0.16, to: 0.38, heavy: -0.08 },
  { color: "hsl(215, 16%, 46%)", speed: 2.8, up: 4.2, life: 0.9, from: 0.07, to: 0.05, heavy: 1 },
];
const SPRAY = [
  { color: "hsl(190, 60%, 95%)", speed: 0.55, up: 5.4, life: 0.95, from: 0.17, to: 0.1, heavy: 1 },
  { color: "hsl(190, 80%, 82%)", speed: 1.5, up: 3.2, life: 0.75, from: 0.1, to: 0.05, heavy: 1 },
];
const SMOKE = { color: "hsl(218, 8%, 30%)", speed: 0.16, up: 0.9, life: 1.5, from: 0.07, to: 0.21, heavy: -0.03 };
const COINS = { color: "hsl(47, 100%, 62%)", speed: 1.5, up: 4.4, life: 1.1, from: 0.09, to: 0.07, heavy: 1 };
const TRAIL = { color: "hsl(210, 14%, 82%)", speed: 0.12, up: 0.1, life: 0.5, from: 0.1, to: 0.04, heavy: 0 };

type Side = -1 | 1;
const SIDES: readonly Side[] = [-1, 1];
const boardOf = (scene: SeaScene, side: Side) => (side < 0 ? scene.mine : scene.target);
const easeOut = (part: number) => 1 - (1 - part) ** 3;

/** A ring of foam with a white buoy where a shell fell into the water. */
function missShape(): BufferGeometry {
  const ring = new TorusGeometry(0.25, 0.035, 5, 18).rotateX(Math.PI / 2);
  return fuse([tinted(ring, "hsl(188, 70%, 92%)", 0, 0.06), tinted(new SphereGeometry(0.105, 10, 8), "hsl(0, 0%, 100%)", 0, 0.1), tinted(new CylinderGeometry(0.02, 0.02, 0.2, 5), "hsl(205, 20%, 60%)", 0, 0.26)]);
}

/** Fire on a red float where a shell hit. */
function hitShape(): BufferGeometry {
  return fuse([
    tinted(new CylinderGeometry(0.2, 0.25, 0.1, 10), "hsl(2, 82%, 46%)", 0, 0.05),
    tinted(new ConeGeometry(0.19, 0.52, 7), "hsl(14, 100%, 52%)", 0, 0.32),
    tinted(new ConeGeometry(0.12, 0.36, 6), "hsl(36, 100%, 56%)", 0.05, 0.27, 0.08),
    tinted(new ConeGeometry(0.075, 0.24, 6), "hsl(54, 100%, 72%)", -0.03, 0.24, 0.13),
  ]);
}

function rocketShape(): BufferGeometry {
  const lying: readonly [number, number, number] = [Math.PI / 2, 0, 0];
  return fuse([
    tinted(new CylinderGeometry(0.06, 0.06, 0.36, 8), "hsl(0, 0%, 94%)", 0, 0, 0, lying),
    tinted(new ConeGeometry(0.06, 0.15, 8), "hsl(4, 84%, 52%)", 0, 0, 0.255, lying),
    tinted(new BoxGeometry(0.24, 0.015, 0.1), "hsl(215, 30%, 30%)", 0, 0, -0.15),
    tinted(new BoxGeometry(0.015, 0.24, 0.1), "hsl(215, 30%, 30%)", 0, 0, -0.15),
    tinted(new ConeGeometry(0.05, 0.22, 7), "hsl(42, 100%, 62%)", 0, 0, -0.29, [-Math.PI / 2, 0, 0]),
  ]);
}

function free(object: Object3D) {
  object.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    if (child instanceof InstancedMesh) child.dispose();
    child.geometry.dispose();
    for (const material of [child.material].flat()) {
      if (material.uniforms?.uNames) material.uniforms.uNames.value.dispose();
      material.map?.dispose();
      material.dispose();
    }
  });
}

/** What the radar found, painted on the water: a dashed block, the number of ship squares in its corner, clear of what burns in the middle. */
function scanMark(count: number): Mesh {
  const picture = document.createElement("canvas");
  picture.width = picture.height = 256;
  const context = picture.getContext("2d")!;
  const color = count > 0 ? "hsl(48, 100%, 66%)" : "hsl(170, 60%, 82%)";
  Object.assign(context, { strokeStyle: color, lineWidth: 9, textAlign: "center", textBaseline: "middle", font: "800 84px system-ui, sans-serif" });
  context.fillStyle = "rgba(6, 40, 60, .34)";
  context.fillRect(8, 8, 240, 240);
  context.setLineDash([22, 14]);
  context.strokeRect(9, 9, 238, 238);
  context.setLineDash([]);
  context.fillStyle = color;
  context.fillRect(166, 166, 82, 82);
  context.fillStyle = "rgba(8, 20, 44, 1)";
  context.fillText(String(count), 207, 212);
  return new Mesh(new PlaneGeometry(2.94, 2.94).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: new CanvasTexture(picture), transparent: true, depthWrite: false }));
}

/** A jagged flash from the clouds down to the origin. */
function boltShape(): BufferGeometry {
  const turns = [0, 0.42, -0.3, 0.5, -0.12, 0.35];
  return fuse(turns.slice(1).map((x, index) => {
    const [from, to] = [new Vector3(turns[index], index * 1.5, 0), new Vector3(x, (index + 1) * 1.5, 0)];
    const part = new CylinderGeometry(0.055, 0.04, from.distanceTo(to), 5).rotateZ(-Math.atan2(to.x - from.x, to.y - from.y));
    return tinted(part, "hsl(56, 100%, 88%)", (from.x + to.x) / 2, (from.y + to.y) / 2, 0);
  }));
}

type Options = { /** Squares along every sea. */ side: number; look: LevelLook; /** The dock has no pictures of the ships yet. */ pictures: boolean; /** Asked for in the address: keep 3D however slowly it draws. */ keep?: boolean };

/** Throws when the browser has no WebGL; `onLost` is called when the context goes away later or frames come too slowly. */
export function startSea3d(parent: HTMLElement, events: SeaStageEvents, { side: squares, look: level, pictures: portraits, keep = false }: Options): SeaStage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Hai vùng biển: bên trái là đội tàu của bạn, bên phải là biển của đối thủ");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
  parent.append(canvas);

  const half = squares / 2;
  const reach = half + RIM;
  const boardX = reach + GAP;
  /** Middle of a square, from the middle of its sea. */
  const cellSpot = (cell: number, y = 0) => new Vector3((cell % squares) + 0.5 - half, y, Math.floor(cell / squares) + 0.5 - half);
  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new Scene();
  scene.add(new HemisphereLight("hsl(200, 100%, 95%)", "hsl(205, 60%, 36%)", 1.9 * level.light));
  const sun = new DirectionalLight(level.sun, 2.6 * level.light);
  sun.position.set(-5, 9, 6);
  scene.add(sun);

  const paint = (color?: string) => new MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 46, specular: "hsl(210, 20%, 28%)", color });
  const looks = { afloat: paint(), wreck: paint("hsl(212, 14%, 30%)"), held: paint("hsl(150, 60%, 90%)"), blocked: paint("hsl(4, 90%, 66%)") };
  const shapes = new Map(SHIPS.map((size) => [size as number, shipShape(size)]));
  const shapeOf = (size: number) => shapes.get(size) ?? shapes.get(2)!;

  // Pictures for the dock, drawn with the same ships before the sea is there.
  const portrait = () => {
    renderer.setPixelRatio(1);
    renderer.setSize(PICTURE.width, PICTURE.height, false);
    const lens = new PerspectiveCamera(20, PICTURE.width / PICTURE.height, 0.1, 60);
    events.onPictures(Object.fromEntries(SHIPS.map((size) => {
      const ship = new Mesh(shapeOf(size), looks.afloat);
      scene.add(ship);
      const away = size * 1.06 + 0.7;
      lens.position.set(away * 0.2, away * 0.62, away);
      lens.lookAt(0, 0.12, 0);
      renderer.render(scene, lens);
      scene.remove(ship);
      return [size, canvas.toDataURL("image/png")];
    })));
  };
  if (portraits) portrait();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));

  const waves = waveTexture();
  const marked = (shape: BufferGeometry, lit = false) => new InstancedMesh(shape, lit ? paint() : new MeshBasicMaterial({ vertexColors: true }), squares * squares);
  const marksOf = () => ({ miss: marked(missShape()), hit: marked(hitShape()), rock: marked(rockShape(level.rock), true), chest: marked(chestShape(), true) });
  const markOf = (mark: number) => (mark === HIT ? "hit" : mark === ROCK ? "rock" : mark === CHEST ? "chest" : "miss");
  type Hull = { mesh: Mesh; sunk: boolean; /** Lifted by an animation: the waves let go of it. */ busy: boolean };
  const seaOf = (side: Side) => {
    const [group, block, marks] = [new Group(), seaBlock(squares, side > 0, waves, level), marksOf()];
    group.position.x = side * boardX;
    for (const mesh of Object.values(marks)) {
      mesh.count = 0;
      mesh.frustumCulled = false;
    }
    group.add(block.mesh, ...Object.values(marks));
    scene.add(group);
    return { group, block, marks, hulls: new Map<string, Hull>(), hits: [] as number[] };
  };
  const seas: Record<Side, ReturnType<typeof seaOf>> = { [-1]: seaOf(-1), 1: seaOf(1) };

  // The ship in hand, over the squares it would take.
  const held = new Mesh(shapeOf(2), looks.held);
  const pad = new Mesh(new BoxGeometry(1, 0.02, 0.96), new MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }));
  held.visible = pad.visible = false;
  seas[-1].group.add(held, pad);

  const air = quick ? null : weather(level.weather, boardX + reach, reach);
  if (air) scene.add(air.mesh);
  const bolt = new Mesh(boltShape(), new MeshBasicMaterial({ vertexColors: true, transparent: true }));
  bolt.visible = false;
  scene.add(bolt);
  const scans = new Group();
  seas[1].group.add(scans);

  const dust = puffs();
  scene.add(dust.mesh);
  const rocket = rocketShape();
  const rocketLook = new MeshBasicMaterial({ vertexColors: true });
  const flash = new SphereGeometry(0.5, 12, 9);
  const ripple = new TorusGeometry(0.42, 0.05, 5, 24).rotateX(Math.PI / 2);

  // Titles over the two seas: plain text drawn by the page, moved to where the camera sees each sea.
  const titles = SIDES.map((side) => {
    const title = document.createElement("div");
    Object.assign(title.style, { position: "absolute", transform: "translate(-50%, -100%)", padding: "4px 16px", borderRadius: "999px", background: side < 0 ? "rgba(8, 84, 110, .86)" : "rgba(112, 62, 8, .86)", border: "2px solid rgba(255, 255, 255, .35)", color: "white", font: "inherit", whiteSpace: "nowrap", pointerEvents: "none" });
    title.style.fontWeight = "700";
    parent.append(title);
    return title;
  });

  // ---- camera -----------------------------------------------------------------------------------------------------
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 160);
  /** 0: only the player's own sea, over the dock; 1: both seas. */
  let wide = 1;
  let shake = 0;
  const poses = [{ x: 0, away: 20, drop: 0 }, { x: 0, away: 20, drop: 0 }];
  const aimCamera = () => {
    const [near, far] = poses;
    const mix = (key: "x" | "away" | "drop") => near[key] + (far[key] - near[key]) * wide;
    const [width, height] = [parent.clientWidth || 1, parent.clientHeight || 1];
    camera.position.copy(EYE).multiplyScalar(mix("away"));
    camera.position.x += mix("x");
    if (shake > 0.001) camera.position.add(new Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    camera.setViewOffset(width, height, 0, mix("drop"), width, height);
  };
  const place = () => {
    camera.updateMatrixWorld();
    for (const [index, side] of SIDES.entries()) {
      const spot = new Vector3(side * boardX, 0.1, -reach - 0.1).project(camera);
      Object.assign(titles[index].style, { left: `${((spot.x + 1) / 2) * 100}%`, top: `${((1 - spot.y) / 2) * 100}%`, visibility: side > 0 && wide < 1 ? "hidden" : "visible" });
    }
  };
  /** As close as shows the seas between the rows of the page above and below them. */
  const pose = (both: boolean, height: number) => {
    const middle = both ? 0 : -boardX;
    const [left, right] = both ? [-boardX - reach, boardX + reach] : [-boardX - reach, -boardX + reach];
    const [top, bottom] = [ROOM.top, both ? ROOM.bottom : ROOM.dock];
    camera.clearViewOffset();
    const span = (away: number) => {
      camera.position.copy(EYE).multiplyScalar(away);
      camera.position.x += middle;
      camera.lookAt(middle, 0, 0);
      camera.updateMatrixWorld();
      const corners = [[left, 0, -reach], [right, 0, -reach], [left, -0.5, reach], [right, -0.5, reach]].map(([x, y, z]) => new Vector3(x, y, z).project(camera));
      const [ys, xs] = [corners.map(({ y }) => ((1 - y) / 2) * height), corners.map(({ x }) => Math.abs(x))];
      return { high: Math.min(...ys), low: Math.max(...ys), wide: Math.max(...xs) };
    };
    let [near, far] = [4, 140];
    for (let step = 0; step < 24; step++) {
      const away = (near + far) / 2;
      const { high, low, wide: share } = span(away);
      if (share > 0.97 || low - high > height - top - bottom) near = away;
      else far = away;
    }
    const { high, low } = span(far);
    return { x: middle, away: far, drop: (high + low) / 2 - (top + height - bottom) / 2 };
  };
  const fit = () => {
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    poses[0] = pose(false, height);
    poses[1] = pose(true, height);
    aimCamera();
    place();
    draw();
  };

  // ---- drawing: a loop only while something moves; with nothing but the water moving, every other frame ----------
  let dead = false;
  let request = 0;
  let drawnAt = 0;
  let last: SeaScene | null = null;
  const moves = new Set<(now: number) => boolean>();
  // Counts only the time the loop runs, over many turns: a question stops the loop, and so does a hidden tab.
  const watch = { ms: 0, frames: 0, last: 0, slow: 0 };
  const forget = () => {
    watch.last = 0;
  };
  document.addEventListener("visibilitychange", forget);
  const tick = (now: number) => {
    request = 0;
    const calm = moves.size === Number(!quick) && !dust.busy();
    if (!calm || now - drawnAt >= IDLE_FRAME_MS) {
      for (const move of [...moves]) if (move(now)) moves.delete(move);
      dust.move(Math.min(0.05, (now - drawnAt) / 1000));
      aimCamera();
      renderer.render(scene, camera);
      drawnAt = now;
      if (watch.last > 0) {
        watch.ms += Math.min(now - watch.last, HICCUP_MS);
        watch.frames += 1;
      }
      watch.last = now;
      if (watch.ms >= WATCH_MS) {
        watch.slow = (watch.frames * 1000) / watch.ms < SLOW_FPS ? watch.slow + 1 : 0;
        Object.assign(watch, { ms: 0, frames: 0 });
        if (watch.slow >= 2 && !keep && !dead) return events.onLost();
      }
    }
    // Behind a question the water waits; whatever is still flying lands first.
    if (dust.busy() || moves.size > (last?.covered && !quick ? 1 : 0)) draw();
    else forget();
  };
  const draw = () => {
    if (!request && !dead) request = requestAnimationFrame(tick);
  };
  /** Calls `step` with 0..1 over `ms`, after `delay`; at once when the player wants no motion. */
  const animate = (ms: number, delay: number, step: (part: number) => void, done?: () => void) => {
    if (quick) {
      step(1);
      return done?.();
    }
    let start = 0;
    moves.add((now) => {
      start ||= now + delay;
      if (now < start) return false;
      const part = Math.min(1, (now - start) / ms);
      step(part);
      if (part < 1) return false;
      done?.();
      return true;
    });
  };
  const observer = new ResizeObserver(fit);
  observer.observe(parent);
  fit();

  const onContextLost = (event: Event) => {
    event.preventDefault();
    if (!dead) events.onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // ---- pointer: the square of a sea under it ----------------------------------------------------------------------
  const ray = new Raycaster();
  const surface = new Plane(new Vector3(0, 1, 0), 0);
  const squareAt = (side: Side, clientX: number, clientY: number): number | null => {
    const area = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((clientX - area.left) / area.width) * 2 - 1, 1 - ((clientY - area.top) / area.height) * 2), camera);
    const point = ray.ray.intersectPlane(surface, new Vector3());
    if (!point) return null;
    const [col, row] = [Math.floor(point.x - side * boardX + half), Math.floor(point.z + half)];
    return col >= 0 && col < squares && row >= 0 && row < squares ? row * squares + col : null;
  };
  let hover: number | null = null;
  canvas.addEventListener("pointermove", (event) => {
    if (last?.placing) return;
    const cell = squareAt(1, event.clientX, event.clientY);
    canvas.style.cursor = cell !== null && last?.armed && (last.reach > 1 || last.target.shot[cell] === 0) ? "crosshair" : "default";
    if (cell === hover) return;
    hover = cell;
    if (cell !== null) events.onAim(cell);
  });
  canvas.addEventListener("click", (event) => {
    const cell = last?.placing ? null : squareAt(1, event.clientX, event.clientY);
    if (cell !== null) events.onPick(cell);
  });

  // ---- ships, marks and what flies ----------------------------------------------------------------------------------
  /** Squares whose shell is still in the air: their mark waits for it. */
  const flying = new Set<string>();
  const lay = (mesh: Mesh, cells: readonly number[], y = 0) => {
    mesh.position.lerpVectors(cellSpot(cells[0], y), cellSpot(cells[cells.length - 1], y), 0.5);
    // Down a column the bow points to the player.
    mesh.rotation.set(0, cells.length > 1 && cells[1] - cells[0] !== 1 ? -Math.PI / 2 : 0, 0);
  };
  const sinkTo = ({ mesh }: Hull, part: number) => {
    mesh.position.y = -0.26 * part;
    mesh.rotation.x = 0.36 * part;
    mesh.rotation.z = -0.1 * part;
    mesh.rotation.order = "YXZ";
  };
  const launch = (side: Side, cells: readonly number[], sunk: boolean): Hull => {
    const hull = { mesh: new Mesh(shapeOf(cells.length), sunk ? looks.wreck : looks.afloat), sunk, busy: false };
    lay(hull.mesh, cells);
    if (sunk) sinkTo(hull, 1);
    seas[side].group.add(hull.mesh);
    seas[side].hulls.set(cells.join(), hull);
    return hull;
  };
  const sink = (hull: Hull, delay: number) => {
    hull.sunk = hull.busy = true;
    animate(SINK_MS, delay, (part) => {
      hull.mesh.visible = true;
      hull.mesh.material = looks.wreck;
      sinkTo(hull, easeOut(part));
      if (!quick && part < 0.7 && Math.random() < 0.5) dust.throw(hull.mesh.getWorldPosition(new Vector3()).add(new Vector3((Math.random() - 0.5) * 1.6, 0.2, 0)), 2, FIRE[1 + Math.floor(Math.random() * 2)]);
    });
  };

  const spot = new Object3D();
  const layMarks = () => {
    if (!last) return;
    for (const side of SIDES) {
      const [board, { marks, block, hits }] = [boardOf(last, side), seas[side]];
      const used = { miss: 0, hit: 0, rock: 0, chest: 0 };
      hits.length = 0;
      board.shot.forEach((mark, cell) => {
        if (mark === 0 || flying.has(`${side}:${cell}`)) return;
        const kind = markOf(mark);
        if (kind === "hit") hits.push(cell);
        // On a ship that is there to see, the fire burns on its deck.
        const onDeck = kind === "hit" && board.ships.some((ship) => ship.includes(cell) && !isSunk(board, ship));
        spot.position.copy(cellSpot(cell, onDeck ? 0.3 : 0));
        spot.rotation.y = kind === "chest" ? 0 : cell * 2.4;
        spot.updateMatrix();
        marks[kind].setMatrixAt(used[kind]++, spot.matrix);
      });
      for (const kind of ["miss", "hit", "rock", "chest"] as const) {
        marks[kind].count = used[kind];
        marks[kind].instanceMatrix.needsUpdate = true;
      }
      block.ships(board.ships);
    }
  };

  const burst = (at: Vector3, hit: boolean) => {
    for (const [index, look] of (hit ? FIRE : SPRAY).entries()) dust.throw(at, hit ? [12, 14, 9, 8][index] : [18, 14][index], look);
    const look = new MeshBasicMaterial({ color: hit ? "hsl(44, 100%, 74%)" : "hsl(188, 90%, 92%)", transparent: true, depthWrite: false });
    const mesh = new Mesh(hit ? flash : ripple, look);
    mesh.position.copy(at);
    scene.add(mesh);
    animate(hit ? 260 : 700, 0, (part) => {
      look.opacity = 1 - part;
      mesh.scale.setScalar(hit ? 0.4 + part * 1.6 : 0.3 + part * 2.2);
      if (hit) shake = (1 - part) * 0.22;
    }, () => {
      scene.remove(mesh);
      look.dispose();
    });
  };

    /** Lightning: there at once, gone in a moment. One soft flash, never a flicker. */
  const strike = (side: Side, cell: number, hit: boolean) => {
    const to = cellSpot(cell, 0.1).add(seas[side].group.position);
    animate(420, 0, (part) => {
      bolt.position.copy(to);
      bolt.visible = part < 1;
      bolt.material.opacity = 1 - part;
    });
    burst(to, hit);
  };

  const fly = (side: Side, { cell, hit, chest }: Shot, delay: number) => {
    const key = `${side}:${cell}`;
    flying.add(key);
    const shell = new Mesh(rocket, rocketLook);
    shell.visible = false;
    scene.add(shell);
    // From the middle of the other sea, in a high arc.
    const from = new Vector3(-side * boardX, 0.5, 0);
    const to = cellSpot(cell, 0.1).add(seas[side].group.position);
    const at = (part: number) => new Vector3().lerpVectors(from, to, part).add(new Vector3(0, Math.sin(Math.PI * part) * ARC, 0));
    const known = last?.targetId;
    animate(FLY_MS, delay, (part) => {
      shell.visible = true;
      shell.position.copy(at(part));
      shell.lookAt(at(Math.min(1, part + 0.02)));
      dust.throw(shell.position, 1, TRAIL);
    }, () => {
      scene.remove(shell);
      flying.delete(key);
      // The player turned to another rival meanwhile: this shell fell into a sea that is no longer there.
      if (side > 0 && known !== last?.targetId) return;
      layMarks();
      burst(to, hit);
      if (chest) dust.throw(to, 26, COINS);
    });
  };

  const rebuild = (side: Side, board: SeaBoard) => {
    const { hulls, group } = seas[side];
    for (const { mesh } of hulls.values()) group.remove(mesh);
    hulls.clear();
    for (const key of [...flying]) if (key.startsWith(`${side}:`)) flying.delete(key);
    for (const ship of board.ships) launch(side, ship, isSunk(board, ship));
  };

  if (!quick) {
    let smoked = 0;
    moves.add((now) => {
      const time = now / 1000;
      for (const side of SIDES) {
        const { block, hulls, hits, marks, group } = seas[side];
        if (!group.visible) continue;
        block.mesh.material.uniforms.uTime.value = time;
        for (const { mesh, sunk, busy } of hulls.values()) {
          if (sunk || busy) continue;
          mesh.position.y = swell(mesh.position.x, mesh.position.z, time);
          mesh.rotation.z = Math.sin(time * 1.2 + mesh.position.x) * 0.022;
        }
        marks.hit.material.color.setScalar(0.9 + Math.sin(time * 17) * 0.08);
        if (hits.length > 0 && now - smoked > 130 && !last?.covered) {
          smoked = now;
          dust.throw(cellSpot(hits[Math.floor(Math.random() * hits.length)], 0.6).add(group.position), 1, SMOKE);
        }
      }
      air?.move(time);
      shake *= 0.9;
      return false;
    });
  }

  const showHeld = ({ placing }: SeaScene) => {
    const hand = placing?.held ?? null;
    held.visible = pad.visible = hand !== null;
    if (!hand) return;
    held.geometry = shapeOf(hand.cells.length);
    held.material = hand.ok ? looks.held : looks.blocked;
    lay(held, hand.cells, 0.16);
    lay(pad, hand.cells, 0.12);
    pad.scale.x = hand.cells.length - 0.04;
    pad.material.color.set(hand.ok ? "hsl(140, 90%, 56%)" : "hsl(2, 95%, 56%)");
  };

  let scanned = "";
  const showScans = ({ scans: found }: SeaScene) => {
    const now = found.map(({ cell, count }) => `${cell}:${count}`).join();
    if (now === scanned) return;
    scanned = now;
    free(scans);
    scans.clear();
    for (const { cell, count } of found) {
      const mark = scanMark(count);
      mark.position.copy(cellSpot(cell, 0.09)).add(new Vector3(1, 0, 1));
      scans.add(mark);
    }
  };

  const setScene = (next: SeaScene) => {
    if (dead) return;
    const before = last;
    last = next;
    for (const side of SIDES) {
      const [was, board] = [before ? boardOf(before, side) : null, boardOf(next, side)];
      const swapped = side > 0 && before !== null && before.targetId !== next.targetId;
      if (!was || was.no !== board.no || swapped) {
        rebuild(side, board);
        if (swapped) animate(RISE_MS, 0, (part) => {
          seas[1].group.position.y = -3.2 * (1 - easeOut(part));
        });
        continue;
      }
      if (next.placing) {
        const wanted = new Set(board.ships.map((ship) => ship.join()));
        for (const [key, { mesh }] of seas[side].hulls) if (!wanted.has(key) && seas[side].hulls.delete(key)) seas[side].group.remove(mesh);
        for (const ship of board.ships) {
          if (seas[side].hulls.has(ship.join())) continue;
          const hull = launch(side, ship, false);
          hull.busy = true;
          animate(DROP_MS, 0, (part) => {
            hull.mesh.position.y = 0.5 * (1 - part * part);
          }, () => {
            hull.busy = false;
            if (!quick) dust.throw(hull.mesh.getWorldPosition(new Vector3()), 14, SPRAY[1]);
          });
        }
        continue;
      }
      const shots = quick ? [] : newShots(was, board);
      const struck = side < 0 ? next.struck.mine : next.struck.target;
      const shells = shots.filter((shot) => !struck.includes(shot.cell));
      for (const { cell, hit } of shots) if (struck.includes(cell)) strike(side, cell, hit);
      shells.forEach((shot, index) => fly(side, shot, index * STAGGER_MS));
      const landed = shells.length > 0 ? FLY_MS + (shells.length - 1) * STAGGER_MS : 0;
      for (const ship of newlySunk(was, board)) {
        // A ship of a rival is first seen when it goes down.
        const hull = seas[side].hulls.get(ship.join()) ?? launch(side, ship, false);
        if (side > 0) hull.mesh.visible = false;
        sink(hull, landed);
      }
    }
    // The fleet the server placed may differ from what was shown last: draw what is really there.
    if (before?.placing && !next.placing) rebuild(-1, next.mine);
    seas[1].group.visible = !next.placing;
    const goal = next.placing ? 0 : 1;
    if (!before) wide = goal;
    else if ((before.placing ? 0 : 1) !== goal) {
      const from = wide;
      animate(CAMERA_MS, 0, (part) => {
        wide = from + (goal - from) * easeOut(part);
        aimCamera();
        place();
      });
    }
    seas[1].block.aim(next.armed ? next.aim : null, next.reach);
    showScans(next);
    showHeld(next);
    titles[0].textContent = next.names.mine;
    titles[1].textContent = next.names.target;
    layMarks();
    aimCamera();
    place();
    draw();
  };

  return {
    setScene,
    cellAt: (clientX, clientY) => squareAt(-1, clientX, clientY),
    destroy: () => {
      dead = true;
      cancelAnimationFrame(request);
      observer.disconnect();
      document.removeEventListener("visibilitychange", forget);
      moves.clear();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      air?.free();
      free(scene);
      for (const thing of [...shapes.values(), ...Object.values(looks), rocket, rocketLook, flash, ripple, waves]) thing.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      for (const title of titles) title.remove();
    },
  };
}
