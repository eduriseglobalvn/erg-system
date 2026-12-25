// The two seas in 3D: low-poly ships built in code, lit without shadows, a handful of draw calls.
// Made for school computers with 4 GB and integrated graphics; everything it creates is freed by destroy().
import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, HemisphereLight,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, RepeatWrapping,
  Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer, type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { SeaScene, SeaStage, SeaStageEvents } from "@/features/games/sea/engine/sea-stage";
import { CELLS, HIT, SIDE, isSunk, newShots, newlySunk, type SeaBoard } from "@/features/games/sea/engine/sea-view";

const MAX_PIXEL_RATIO = 1.5;
const FOV = 34;
const HALF = SIDE / 2;
/** Middle of each sea, left and right of the centre. */
const BOARD_X = 5.2;
const BOARD_PIXELS = 1024;
const WATER_PIXELS = 256;
const FLY_MS = 620;
const BLAST_MS = 520;
const SINK_MS = 1100;
const STAGGER_MS = 180;
const ARC = 3.2;
/** Nothing but the water moves: half the frames are enough. */
const IDLE_FRAME_MS = 30;
const WATCH_MS = 3000;
const SLOW_FPS = 18;
/** A question card opening stops the page for up to a second, also on a fast computer: one hiccup counts for this much. */
const HICCUP_MS = 250;

type Side = -1 | 1;
const SIDES: readonly Side[] = [-1, 1];
const boardOf = (scene: SeaScene, side: Side) => (side < 0 ? scene.mine : scene.target);

const cellSpot = (side: Side, cell: number, y = 0) => new Vector3(side * BOARD_X + (cell % SIDE) + 0.5 - HALF, y, Math.floor(cell / SIDE) + 0.5 - HALF);

/** A part of a merged shape: its colour goes into the vertices, so a whole ship is one draw call. */
function tinted(shape: BufferGeometry, color: string, x = 0, y = 0, z = 0): BufferGeometry {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  if (geometry !== shape) shape.dispose();
  const { r, g, b } = new Color(color);
  const count = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) colors.set([r, g, b], index * 3);
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.translate(x, y, z);
  return geometry;
}

function fuse(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

const HULL = "hsl(213, 24%, 50%)";
const KEEL = "hsl(6, 70%, 48%)";
const DECK = "hsl(36, 34%, 74%)";
const CABIN = "hsl(210, 24%, 92%)";
const DARK = "hsl(215, 30%, 24%)";
const FUNNEL = "hsl(28, 92%, 56%)";

/** A ship `size` squares long, lying along x with the bow at +x, sitting on the water at y = 0. */
function shipShape(size: number): BufferGeometry {
  const body = size - 1;
  const end = (length: number, forward: boolean) => {
    const cone = new ConeGeometry(0.27, length, 4);
    cone.rotateY(Math.PI / 4);
    cone.rotateZ(forward ? -Math.PI / 2 : Math.PI / 2);
    cone.scale(1, 0.8, 1.2);
    return cone;
  };
  const cabinX = -body * 0.14;
  const parts = [
    tinted(new BoxGeometry(body, 0.3, 0.46), HULL, 0, 0.13),
    tinted(new BoxGeometry(body, 0.07, 0.47), KEEL, 0, 0.0),
    tinted(end(0.5, true), HULL, body / 2 + 0.25, 0.13),
    tinted(end(0.26, false), HULL, -body / 2 - 0.13, 0.13),
    tinted(new BoxGeometry(body, 0.03, 0.4), DECK, 0, 0.29),
    tinted(new BoxGeometry(0.4, 0.24, 0.3), CABIN, cabinX, 0.42),
    tinted(new BoxGeometry(0.41, 0.07, 0.31), DARK, cabinX, 0.46),
    tinted(new CylinderGeometry(0.014, 0.014, 0.36, 5), DARK, cabinX + 0.1, 0.72),
  ];
  if (size >= 3) {
    parts.push(tinted(new CylinderGeometry(0.07, 0.09, 0.26, 8), FUNNEL, cabinX - 0.06, 0.66));
    parts.push(tinted(new CylinderGeometry(0.11, 0.13, 0.1, 8), DARK, body * 0.32, 0.35), tinted(new BoxGeometry(0.3, 0.04, 0.04), DARK, body * 0.32 + 0.18, 0.37));
  }
  if (size >= 4) {
    parts.push(tinted(new CylinderGeometry(0.11, 0.13, 0.1, 8), DARK, -body * 0.38, 0.35), tinted(new BoxGeometry(0.3, 0.04, 0.04), DARK, -body * 0.38 - 0.18, 0.37));
  }
  const shape = fuse(parts);
  // The bow is longer than the stern: back to the middle of its squares.
  shape.translate(-0.12, 0, 0);
  return shape;
}

/** A splash left where a shell fell into the water. */
function missShape(): BufferGeometry {
  const ring = new TorusGeometry(0.2, 0.045, 5, 14);
  ring.rotateX(Math.PI / 2);
  return fuse([tinted(ring, "hsl(0, 0%, 100%)", 0, 0.03), tinted(new SphereGeometry(0.07, 8, 6), "hsl(195, 60%, 88%)", 0, 0.05)]);
}

/** Fire and smoke where a shell hit. */
function hitShape(): BufferGeometry {
  return fuse([
    tinted(new ConeGeometry(0.2, 0.46, 6), "hsl(14, 96%, 54%)", 0, 0.24),
    tinted(new ConeGeometry(0.11, 0.3, 5), "hsl(46, 100%, 62%)", 0.02, 0.2, 0.06),
    tinted(new SphereGeometry(0.15, 7, 5), "hsl(220, 10%, 26%)", 0.03, 0.62),
  ]);
}

/** A lighthouse on its rock between the seas, and two buoys: only to look at. */
function sceneryShape(): BufferGeometry {
  const rock = new SphereGeometry(1.5, 7, 5);
  rock.scale(1, 0.32, 0.8);
  const roof = new ConeGeometry(0.3, 0.34, 8);
  const buoy = (x: number, z: number) => [tinted(new CylinderGeometry(0.16, 0.2, 0.16, 8), "hsl(6, 78%, 52%)", x, 0.06, z), tinted(new ConeGeometry(0.1, 0.34, 6), "hsl(46, 96%, 60%)", x, 0.3, z)];
  const lighthouse = fuse([
    tinted(rock, "hsl(38, 42%, 66%)"),
    tinted(new CylinderGeometry(0.24, 0.34, 0.6, 8), "hsl(0, 0%, 96%)", 0, 0.7),
    tinted(new CylinderGeometry(0.2, 0.24, 0.5, 8), "hsl(6, 78%, 52%)", 0, 1.25),
    tinted(new CylinderGeometry(0.16, 0.2, 0.5, 8), "hsl(0, 0%, 96%)", 0, 1.75),
    tinted(new CylinderGeometry(0.22, 0.22, 0.2, 8), "hsl(48, 100%, 70%)", 0, 2.1),
    tinted(roof, "hsl(215, 30%, 24%)", 0, 2.37),
  ]);
  // Small enough to stand in the gap between the two seas.
  lighthouse.scale(0.55, 0.55, 0.55);
  return fuse([lighthouse, ...buoy(0, -2.8), ...buoy(0, 2.8)]);
}

/** Grid, frame and the names of the squares; half a square of margin all round carries the letters and numbers. */
function drawBoard(context: CanvasRenderingContext2D, size: number, enemy: boolean) {
  const cell = size / (SIDE + 1);
  const edge = cell / 2;
  const span = cell * SIDE;
  context.clearRect(0, 0, size, size);
  context.fillStyle = enemy ? "hsla(215, 70%, 20%, .46)" : "hsla(188, 90%, 70%, .26)";
  context.beginPath();
  context.roundRect(edge, edge, span, span, cell * 0.14);
  context.fill();
  context.strokeStyle = "hsla(0, 0%, 100%, .5)";
  context.lineWidth = size * 0.0035;
  context.beginPath();
  for (let line = 1; line < SIDE; line++) {
    context.moveTo(edge + line * cell, edge);
    context.lineTo(edge + line * cell, edge + span);
    context.moveTo(edge, edge + line * cell);
    context.lineTo(edge + span, edge + line * cell);
  }
  context.stroke();
  context.strokeStyle = enemy ? "hsla(42, 100%, 70%, .95)" : "hsla(0, 0%, 100%, .95)";
  context.lineWidth = size * 0.008;
  context.beginPath();
  context.roundRect(edge, edge, span, span, cell * 0.14);
  context.stroke();
  context.fillStyle = "hsla(0, 0%, 100%, .95)";
  context.font = `700 ${Math.round(cell * 0.34)}px system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (let index = 0; index < SIDE; index++) {
    context.fillText("ABCDEFGH"[index], edge + (index + 0.5) * cell, edge * 0.52);
    context.fillText(String(index + 1), edge * 0.5, edge + (index + 0.5) * cell);
  }
}

/** Light and dark streaks that tile, so the water can drift without a seam. */
function drawWater(context: CanvasRenderingContext2D, size: number) {
  context.fillStyle = "hsl(203, 80%, 44%)";
  context.fillRect(0, 0, size, size);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  context.lineCap = "round";
  for (let streak = 0; streak < 46; streak++) {
    const [x, y, length] = [next() * size, size * (0.04 + next() * 0.93), size * (0.08 + next() * 0.16)];
    context.strokeStyle = streak % 3 === 0 ? "hsla(210, 85%, 30%, .35)" : "hsla(188, 95%, 78%, .42)";
    context.lineWidth = size * (0.008 + next() * 0.01);
    for (const shift of [0, -size]) {
      context.beginPath();
      context.moveTo(x + shift, y);
      context.quadraticCurveTo(x + shift + length / 2, y - size * 0.02, x + shift + length, y);
      context.stroke();
    }
  }
}

function painted(size: number, draw: (context: CanvasRenderingContext2D, size: number) => void): CanvasTexture {
  const picture = document.createElement("canvas");
  picture.width = picture.height = size;
  draw(picture.getContext("2d")!, size);
  const texture = new CanvasTexture(picture);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function free(object: Object3D) {
  object.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    if (child instanceof InstancedMesh) child.dispose();
    child.geometry.dispose();
    for (const material of [child.material].flat() as (Material & { map?: CanvasTexture | null })[]) {
      material.map?.dispose();
      material.dispose();
    }
  });
}

type Options = { /** Asked for in the address: keep 3D however slowly it draws. */ keep?: boolean };

/** Throws when the browser has no WebGL; `onLost` is called when the context goes away later or frames come too slowly. */
export function startSea3d(parent: HTMLElement, events: SeaStageEvents, { keep = false }: Options = {}): SeaStage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Hai vùng biển: bên trái là đội tàu của bạn, bên phải là biển của đối thủ");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
  parent.append(canvas);
  const before = parent.style.background;
  parent.style.background = "linear-gradient(hsl(200, 85%, 74%), hsl(203, 80%, 44%) 38%)";

  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 120);
  const home = new Vector3();
  scene.add(new HemisphereLight("hsl(200, 100%, 96%)", "hsl(205, 60%, 40%)", 1.7));
  const sun = new DirectionalLight("hsl(42, 100%, 92%)", 1.7);
  sun.position.set(-5, 10, 6);
  scene.add(sun);

  const waterMap = painted(WATER_PIXELS, drawWater);
  waterMap.wrapS = waterMap.wrapT = RepeatWrapping;
  waterMap.repeat.set(16, 10);
  const water = new Mesh(new PlaneGeometry(96, 60), new MeshBasicMaterial({ map: waterMap }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.04;
  scene.add(water);

  for (const side of SIDES) {
    const map = painted(BOARD_PIXELS, (context, size) => drawBoard(context, size, side > 0));
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const board = new Mesh(new PlaneGeometry(SIDE + 1, SIDE + 1), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    board.rotation.x = -Math.PI / 2;
    board.position.set(side * BOARD_X, 0, 0);
    scene.add(board);
  }

  const afloat = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const wreck = new MeshLambertMaterial({ vertexColors: true, flatShading: true, color: "hsl(210, 12%, 34%)" });
  scene.add(new Mesh(sceneryShape(), new MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  const shapes = new Map<number, BufferGeometry>();
  const shapeOf = (size: number) => shapes.get(size) ?? shapes.set(size, shipShape(size)).get(size)!;

  const marks = { miss: new InstancedMesh(missShape(), new MeshBasicMaterial({ vertexColors: true }), CELLS * 2), hit: new InstancedMesh(hitShape(), new MeshBasicMaterial({ vertexColors: true }), CELLS * 2) };
  for (const mesh of Object.values(marks)) {
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  // The square aimed at: a gold frame that lies on the water.
  const frame = fuse([-1, 1].flatMap((sign) => [tinted(new BoxGeometry(0.96, 0.05, 0.09), "hsl(46, 100%, 62%)", 0, 0, sign * 0.435), tinted(new BoxGeometry(0.09, 0.05, 0.96), "hsl(46, 100%, 62%)", sign * 0.435, 0, 0)]));
  const aim = new Mesh(frame, new MeshBasicMaterial({ vertexColors: true }));
  aim.visible = false;
  scene.add(aim);

  const shellShape = new SphereGeometry(0.11, 8, 6);
  const shellLook = new MeshBasicMaterial({ color: "hsl(220, 20%, 14%)" });
  const fireball = new SphereGeometry(0.5, 10, 8);
  const ripple = new TorusGeometry(0.42, 0.06, 5, 20);
  ripple.rotateX(Math.PI / 2);
  const spout = new ConeGeometry(0.16, 1.1, 7);
  spout.translate(0, 0.55, 0);

  // Titles over the two seas: plain text drawn by the page, moved to where the camera sees each sea.
  const titles = SIDES.map(() => {
    const title = document.createElement("div");
    Object.assign(title.style, { position: "absolute", transform: "translate(-50%, -100%)", padding: "4px 14px", borderRadius: "999px", background: "rgba(12, 24, 52, .72)", color: "white", font: "inherit", whiteSpace: "nowrap", pointerEvents: "none" });
    title.style.fontWeight = "700";
    parent.append(title);
    return title;
  });

  // ---- drawing: a loop only while something moves; with nothing but the water moving, every other frame ----------
  let dead = false;
  let request = 0;
  let drawnAt = 0;
  let shake = 0;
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
    const calm = moves.size === Number(!quick);
    if (!calm || now - drawnAt >= IDLE_FRAME_MS) {
      for (const move of [...moves]) if (move(now)) moves.delete(move);
      camera.position.copy(home);
      if (shake > 0.001) camera.position.add(new Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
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
    if (moves.size > (last?.covered && !quick ? 1 : 0)) draw();
    else forget();
  };
  const draw = () => {
    if (!request && !dead) request = requestAnimationFrame(tick);
  };

  const place = () => {
    for (const [index, side] of SIDES.entries()) {
      const spot = new Vector3(side * BOARD_X, 0, -HALF - 0.62).project(camera);
      Object.assign(titles[index].style, { left: `${((spot.x + 1) / 2) * 100}%`, top: `${((1 - spot.y) / 2) * 100}%` });
    }
  };
  const fit = () => {
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // As close as shows both seas: the width decides on most screens, the depth on a very wide one.
    const tan = Math.tan((FOV * Math.PI) / 360);
    const distance = Math.max(((HALF + 2.6) / tan) * 0.9, (BOARD_X + HALF + 1.1) / tan / camera.aspect);
    home.set(0, distance * 0.84, 0.5 + distance * 0.54);
    camera.position.copy(home);
    camera.lookAt(0, 0, 0.5);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    place();
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(parent);
  fit();

  const onContextLost = (event: Event) => {
    event.preventDefault();
    if (!dead) events.onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // ---- pointer: the square of the target's sea under it -----------------------------------------------------------
  const ray = new Raycaster();
  const surface = new Plane(new Vector3(0, 1, 0), 0);
  const cellAt = (event: MouseEvent): number | null => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    const point = ray.ray.intersectPlane(surface, new Vector3());
    if (!point) return null;
    const [col, row] = [Math.floor(point.x - BOARD_X + HALF), Math.floor(point.z + HALF)];
    return col >= 0 && col < SIDE && row >= 0 && row < SIDE ? row * SIDE + col : null;
  };
  let hover: number | null = null;
  canvas.addEventListener("pointermove", (event) => {
    const cell = cellAt(event);
    canvas.style.cursor = cell !== null && last?.armed && last.target.shot[cell] === 0 ? "crosshair" : "default";
    if (cell === hover) return;
    hover = cell;
    if (cell !== null) events.onAim(cell);
  });
  canvas.addEventListener("click", (event) => {
    const cell = cellAt(event);
    if (cell !== null) events.onPick(cell);
  });

  // ---- ships, marks and what flies ----------------------------------------------------------------------------------
  type Hull = { mesh: Mesh; sunk: boolean; phase: number };
  const hulls: Record<Side, Map<string, Hull>> = { [-1]: new Map(), 1: new Map() };
  /** Squares whose shell is still in the air: their mark waits for it. */
  const flying = new Set<string>();

  const lie = (hull: Hull, down: number) => {
    hull.mesh.position.y = -0.2 * down;
    hull.mesh.rotation.z = 0.32 * down;
  };
  const launch = (side: Side, ship: readonly number[], sunk: boolean): Hull => {
    const mesh = new Mesh(shapeOf(ship.length), sunk ? wreck : afloat);
    const [head, tail] = [cellSpot(side, ship[0]), cellSpot(side, ship[ship.length - 1])];
    mesh.position.lerpVectors(head, tail, 0.5);
    // Along a column the bow points down the screen.
    if (ship.length > 1 && ship[1] - ship[0] !== 1) mesh.rotation.y = -Math.PI / 2;
    const hull = { mesh, sunk, phase: ship[0] * 1.7 };
    if (sunk) lie(hull, 1);
    scene.add(mesh);
    hulls[side].set(ship.join(), hull);
    return hull;
  };
  const sink = (hull: Hull, delay: number) => {
    hull.sunk = true;
    let start = 0;
    moves.add((now) => {
      start ||= now + delay;
      if (now < start) return false;
      hull.mesh.visible = true;
      hull.mesh.material = wreck;
      const done = Math.min(1, (now - start) / SINK_MS);
      lie(hull, done * (2 - done));
      return done >= 1;
    });
  };

  const spot = new Object3D();
  const layMarks = () => {
    if (!last) return;
    const used = { miss: 0, hit: 0 };
    for (const side of SIDES) {
      const board = boardOf(last, side);
      board.shot.forEach((mark, cell) => {
        if (mark === 0 || flying.has(`${side}:${cell}`)) return;
        const kind = mark === HIT ? "hit" : "miss";
        // On the player's own sea a hit burns on the deck of the ship.
        spot.position.copy(cellSpot(side, cell, kind === "hit" && side < 0 ? 0.22 : 0));
        spot.rotation.y = cell * 2.4;
        spot.updateMatrix();
        marks[kind].setMatrixAt(used[kind]++, spot.matrix);
      });
    }
    for (const kind of ["miss", "hit"] as const) {
      marks[kind].count = used[kind];
      marks[kind].instanceMatrix.needsUpdate = true;
    }
  };

  const blast = (at: Vector3, hit: boolean) => {
    const look = new MeshBasicMaterial({ color: hit ? "hsl(28, 100%, 60%)" : "hsl(0, 0%, 100%)", transparent: true, depthWrite: false });
    const burst = hit ? [new Mesh(fireball, look)] : [new Mesh(ripple, look), new Mesh(spout, look)];
    for (const mesh of burst) {
      mesh.position.copy(at);
      scene.add(mesh);
    }
    let start = 0;
    moves.add((now) => {
      start ||= now;
      const done = Math.min(1, (now - start) / BLAST_MS);
      look.opacity = 1 - done * done;
      burst[0].scale.setScalar(0.3 + done * (hit ? 1.5 : 1.3));
      burst[1]?.scale.set(1, Math.sin(Math.PI * done), 1);
      if (hit) shake = (1 - done) * 0.16;
      if (done < 1) return false;
      scene.remove(...burst);
      look.dispose();
      return true;
    });
  };

  const fly = (side: Side, cell: number, hit: boolean, delay: number) => {
    const key = `${side}:${cell}`;
    flying.add(key);
    const shell = new Mesh(shellShape, shellLook);
    shell.visible = false;
    scene.add(shell);
    // From the middle of the other sea, in a high arc.
    const from = new Vector3(-side * BOARD_X, 0.5, 0);
    const to = cellSpot(side, cell, 0.1);
    let start = 0;
    moves.add((now) => {
      start ||= now + delay;
      const done = (now - start) / FLY_MS;
      if (done < 0) return false;
      if (done < 1) {
        shell.visible = true;
        shell.position.lerpVectors(from, to, done);
        shell.position.y += Math.sin(Math.PI * done) * ARC;
        return false;
      }
      scene.remove(shell);
      flying.delete(key);
      layMarks();
      blast(to, hit);
      return true;
    });
  };

  const rebuild = (side: Side, board: SeaBoard) => {
    for (const { mesh } of hulls[side].values()) scene.remove(mesh);
    hulls[side].clear();
    for (const key of [...flying]) if (key.startsWith(`${side}:`)) flying.delete(key);
    for (const ship of board.ships) launch(side, ship, isSunk(board, ship));
  };

  if (!quick) {
    moves.add((now) => {
      waterMap.offset.set(now * 0.000011, now * 0.000007);
      for (const side of SIDES) {
        for (const hull of hulls[side].values()) {
          if (hull.sunk) continue;
          hull.mesh.position.y = Math.sin(now * 0.0016 + hull.phase) * 0.022;
          hull.mesh.rotation.z = Math.sin(now * 0.0012 + hull.phase) * 0.02;
        }
      }
      aim.scale.setScalar(1 + Math.sin(now * 0.007) * 0.05);
      shake *= 0.9;
      return false;
    });
  }

  const setScene = (next: SeaScene) => {
    if (dead) return;
    for (const side of SIDES) {
      const [was, board] = [last ? boardOf(last, side) : null, boardOf(next, side)];
      if (!was || was.no !== board.no) {
        rebuild(side, board);
        continue;
      }
      const shots = quick ? [] : newShots(was, board);
      shots.forEach(({ cell, hit }, index) => fly(side, cell, hit, index * STAGGER_MS));
      const landed = shots.length > 0 ? FLY_MS + (shots.length - 1) * STAGGER_MS : 0;
      for (const ship of newlySunk(was, board)) {
        // A ship of the target is first seen when it goes down.
        const hull = hulls[side].get(ship.join()) ?? launch(side, ship, false);
        if (quick) {
          hull.sunk = true;
          hull.mesh.material = wreck;
          lie(hull, 1);
        } else {
          if (side > 0) hull.mesh.visible = false;
          sink(hull, landed);
        }
      }
    }
    aim.visible = next.armed && next.aim !== null;
    if (next.aim !== null) aim.position.copy(cellSpot(1, next.aim, 0.05));
    titles[0].textContent = next.names.mine;
    titles[1].textContent = next.names.target;
    last = next;
    layMarks();
    draw();
  };

  return {
    setScene,
    destroy: () => {
      dead = true;
      cancelAnimationFrame(request);
      observer.disconnect();
      document.removeEventListener("visibilitychange", forget);
      moves.clear();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      free(scene);
      for (const shape of [...shapes.values(), shellShape, fireball, ripple, spout]) shape.dispose();
      for (const look of [afloat, wreck, shellLook]) look.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      for (const title of titles) title.remove();
      parent.style.background = before;
    },
  };
}
