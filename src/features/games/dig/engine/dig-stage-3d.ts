// The beach in 3D: low-poly pieces built in code, lit without shadows, and drawn only while something moves.
// Made for school computers with 4 GB and integrated graphics: the squares are one instanced mesh, the numbers one
// texture, about twenty draw calls in all. Everything it creates is freed by destroy().
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, Plane,
  PlaneGeometry, Points, PointsMaterial, Raycaster, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
  type Material,
} from "three";

import { SAND, WET, drawFace } from "@/features/games/dig/engine/dig-draw";
import type { DigEvents, DigStage } from "@/features/games/dig/engine/dig-stage";
import { CRAB, FLAG, uncovered } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

const MOST = 12 * 12;
const MAX_PIXEL_RATIO = 1.5;
const FACE_PIXELS = 1024;
const FOV = 36;
const TALL = 0.36;
const LOW = 0.06;
const FACE_Y = 0.09;
const OPEN_MS = 260;
const RING_MS = 45;
const RISE_MS = 22;
const CRAB_MS = 1500;
const CONFETTI_MS = 2200;
/** Frames slower than this, many in a row, send the game to the flat beach. */
const SLOW_FRAME_MS = 66;
const SLOW_FRAMES = 24;

const lambert = (color: string) => new MeshLambertMaterial({ color });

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

/** A soft dark disc on the sand: the only shadow there is, and it costs two triangles. */
function shade(radius: number) {
  const disc = new Mesh(new CircleGeometry(radius, 16), new MeshBasicMaterial({ color: "rgb(70,50,20)", transparent: true, opacity: 0.22, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.012;
  return disc;
}

function palm() {
  const group = new Group();
  // The trunk leans in three pieces, each a little further.
  [0, 1, 2].forEach((piece) => {
    const part = new Mesh(new CylinderGeometry(0.1 - piece * 0.015, 0.13 - piece * 0.015, 0.72, 6), lambert(piece % 2 ? "rgb(168,120,72)" : "rgb(150,104,60)"));
    part.position.set(piece * piece * 0.07, 0.34 + piece * 0.66, 0);
    part.rotation.z = -piece * 0.14;
    group.add(part);
  });
  const crown = new Group();
  crown.position.set(0.32, 2.0, 0);
  for (let leaf = 0; leaf < 7; leaf++) {
    const blade = new Mesh(new ConeGeometry(0.24, 1.5, 4), lambert(leaf % 2 ? "rgb(72,178,96)" : "rgb(46,148,78)"));
    blade.scale.z = 0.22;
    blade.geometry.translate(0, 0.75, 0);
    const arm = new Group();
    arm.rotation.y = (leaf * Math.PI * 2) / 7;
    blade.rotation.z = -Math.PI / 2 - 0.42;
    arm.add(blade);
    crown.add(arm);
  }
  for (const side of [-1, 1]) {
    const nut = new Mesh(new SphereGeometry(0.1, 6, 5), lambert("rgb(92,62,36)"));
    nut.position.set(side * 0.1, -0.1, 0.06);
    crown.add(nut);
  }
  group.add(crown, shade(0.9));
  return group;
}

function umbrella() {
  const group = new Group();
  const pole = new Mesh(new CylinderGeometry(0.03, 0.03, 1.5, 5), lambert("rgb(240,240,240)"));
  pole.position.y = 0.75;
  const top = new Mesh(new ConeGeometry(0.95, 0.42, 8), new MeshLambertMaterial({ color: "rgb(240,84,84)", flatShading: true }));
  top.position.y = 1.5;
  const towel = new Mesh(new BoxGeometry(0.6, 0.03, 1.1), lambert("rgb(86,170,240)"));
  towel.position.set(0.25, 0.03, 0.35);
  towel.rotation.y = 0.3;
  group.add(pole, top, towel, shade(0.95));
  group.rotation.z = -0.08;
  return group;
}

function chest() {
  const group = new Group();
  const wood = lambert("rgb(140,88,46)");
  const box = new Mesh(new BoxGeometry(0.7, 0.36, 0.46), wood);
  box.position.y = 0.18;
  const lid = new Mesh(new CylinderGeometry(0.23, 0.23, 0.7, 8, 1, false, 0, Math.PI), wood);
  lid.rotation.set(0, 0, Math.PI / 2);
  lid.position.y = 0.36;
  const band = new Mesh(new BoxGeometry(0.12, 0.5, 0.5), lambert("rgb(240,196,70)"));
  band.position.y = 0.26;
  group.add(box, lid, band, shade(0.6));
  return group;
}

function starfish() {
  const star = new Mesh(new CylinderGeometry(0.26, 0.26, 0.06, 5), new MeshLambertMaterial({ color: "rgb(250,140,90)", flatShading: true }));
  star.position.y = 0.04;
  return star;
}

function bush() {
  const group = new Group();
  [[0, 0.28], [0.3, 0.2], [-0.26, 0.22]].forEach(([x, radius]) => {
    const leaf = new Mesh(new IcosahedronGeometry(radius, 0), new MeshLambertMaterial({ color: "rgb(70,170,92)", flatShading: true }));
    leaf.position.set(x, radius * 0.7, 0);
    group.add(leaf);
  });
  group.add(shade(0.55));
  return group;
}

function rock(radius: number) {
  const group = new Group();
  const stone = new Mesh(new IcosahedronGeometry(radius, 0), new MeshLambertMaterial({ color: "rgb(150,156,164)", flatShading: true }));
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

function crab() {
  const group = new Group();
  const red = lambert("rgb(229,72,63)");
  const body = new Mesh(new SphereGeometry(0.26, 12, 8), red);
  body.scale.set(1, 0.6, 0.8);
  group.add(body);
  for (const side of [-1, 1]) {
    const claw = new Mesh(new SphereGeometry(0.12, 8, 6), red);
    claw.position.set(side * 0.34, 0.14, 0.12);
    const eye = new Mesh(new SphereGeometry(0.06, 8, 6), new MeshBasicMaterial({ color: "rgb(255,255,255)" }));
    eye.position.set(side * 0.1, 0.17, 0.14);
    const pupil = new Mesh(new SphereGeometry(0.03, 6, 4), new MeshBasicMaterial({ color: "rgb(32,36,44)" }));
    pupil.position.set(side * 0.1, 0.18, 0.19);
    group.add(claw, eye, pupil);
  }
  group.visible = false;
  return group;
}

/** Specks thrown up from one spot: sand from a crab, coloured paper over a cleared beach. */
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

export function startDig3d(parent: HTMLElement, events: DigEvents, onLost: () => void): DigStage {
  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", cursor: "pointer" });
  parent.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 120);
  scene.add(new HemisphereLight("rgb(234,248,255)", "rgb(236,206,150)", 1.7));
  const sun = new DirectionalLight("rgb(255,244,214)", 1.6);
  sun.position.set(4, 8, 3);
  scene.add(sun);

  // ---- the island: `land` is a disc of radius 1, scaled with the side of the beach; the squares are 1 wide ----
  const DEEP = "rgb(22,128,176)";
  const land = new Group();
  const sea = new Mesh(new CircleGeometry(90, 24), new MeshBasicMaterial({ color: DEEP }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.5;
  const shallows = new Mesh(new CircleGeometry(3, 48), new MeshBasicMaterial({ map: lagoon(DEEP) }));
  shallows.rotation.x = -Math.PI / 2;
  shallows.position.y = -0.47;
  const wet = new Mesh(new CylinderGeometry(1.04, 1.1, 0.3, 48), lambert("rgb(218,184,126)"));
  wet.position.y = -0.33;
  const shore = new Mesh(new CylinderGeometry(0.97, 1.04, 0.5, 48), lambert("rgb(246,222,170)"));
  shore.position.y = -0.25;
  land.add(shallows, wet, shore);
  scene.add(sea, land);
  // Where the things on the sand stand, in half sides of the beach from its middle.
  const props: { node: Object3D; x: number; z: number; turn: number }[] = [
    { node: palm(), x: -1.08, z: -1.0, turn: 0.4 },
    { node: palm(), x: 1.12, z: -0.92, turn: 2.6 },
    { node: palm(), x: -1.12, z: 0.95, turn: 4.4 },
    { node: umbrella(), x: 1.3, z: 0.1, turn: 0.5 },
    { node: chest(), x: -1.32, z: -0.5, turn: 1.2 },
    { node: bush(), x: -0.5, z: -1.32, turn: 0 },
    { node: bush(), x: 0.75, z: -1.3, turn: 1 },
    { node: bush(), x: 0.15, z: -1.3, turn: 2 },
    { node: rock(0.42), x: 1.15, z: 0.98, turn: 0 },
    { node: rock(0.28), x: 0.86, z: 1.2, turn: 1 },
    { node: rock(0.34), x: -1.36, z: 0.38, turn: 2 },
    { node: starfish(), x: 1.3, z: 0.62, turn: 0.3 },
    { node: starfish(), x: -1.3, z: 0.7, turn: 1.1 },
  ];
  scene.add(...props.map(({ node }) => node));
  // A wooden frame around the squares, and dark sand under them so the gaps read as grooves.
  const beams = [0, 1, 2, 3].map(() => new Mesh(new BoxGeometry(1, 0.26, 0.3), lambert("rgb(168,116,66)")));
  const tray = new Mesh(new PlaneGeometry(1, 1), lambert("rgb(150,112,62)"));
  tray.rotation.x = -Math.PI / 2;
  tray.position.y = 0.02;
  scene.add(...beams, tray);

  // ---- squares, numbers, flags ----------------------------------------------------------------------------------
  const tiles = new InstancedMesh(new CylinderGeometry(0.4 * Math.SQRT2, 0.47 * Math.SQRT2, TALL, 4).rotateY(Math.PI / 4), new MeshLambertMaterial({ flatShading: true }), MOST);
  tiles.frustumCulled = false;
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = faceCanvas.height = FACE_PIXELS;
  const faceTexture = new CanvasTexture(faceCanvas);
  faceTexture.colorSpace = SRGBColorSpace;
  const faces = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  faces.rotation.x = -Math.PI / 2;
  faces.position.y = FACE_Y;
  const poles = new InstancedMesh(new CylinderGeometry(0.035, 0.035, 0.74, 5), lambert("rgb(91,70,54)"), MOST);
  const cloths = new InstancedMesh(new BoxGeometry(0.38, 0.26, 0.03), lambert("rgb(229,52,43)"), MOST);
  poles.frustumCulled = cloths.frustumCulled = false;
  const ring = new Mesh(new TorusGeometry(0.64, 0.05, 4, 4), new MeshBasicMaterial({ color: "rgb(255,210,31)" }));
  ring.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  ring.visible = false;
  const pinch = crab();
  const sandBurst = specks(28, 0.14, [SAND[0], WET[0]]);
  const confetti = specks(180, 0.2, ["rgb(255,210,31)", "rgb(255,93,115)", "rgb(61,220,151)", "rgb(74,163,255)", "rgb(255,255,255)"]);
  scene.add(tiles, faces, poles, cloths, ring, pinch, sandBurst, confetti);

  // ---- drawing only while something moves ---------------------------------------------------------------------
  const moves = new Set<(now: number, elapsed: number) => boolean>();
  let frame = 0;
  let last = 0;
  let slow = 0;
  let dead = false;
  const tick = (now: number) => {
    frame = 0;
    if (dead) return;
    const elapsed = last ? now - last : 16;
    last = now;
    for (const move of moves) if (move(now, elapsed)) moves.delete(move);
    renderer.render(scene, camera);
    // For the trial scripts: what one frame costs.
    if (import.meta.env.DEV) Object.assign(window, { __digInfo: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles } });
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
  const fit = () => {
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // As close as shows the whole beach with its shore: the height decides on a wide screen, the width on a narrow one.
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

  // ---- the squares: 1 stands covered, 0 lies dug ----------------------------------------------------------------
  const height = new Float32Array(MOST).fill(1);
  const goal = new Float32Array(MOST).fill(1);
  const wait = new Float32Array(MOST);
  const spot = (cell: number, into = new Vector3()) => into.set((cell % side) + 0.5 - side / 2, 0, Math.floor(cell / side) + 0.5 - side / 2);
  const dummy = new Object3D();
  const [sandA, sandB, wetA, wetB, mixed] = [new Color(SAND[0]), new Color(SAND[1]), new Color(WET[0]), new Color(WET[1]), new Color()];
  const place = (cell: number) => {
    const up = height[cell];
    const tall = LOW + (TALL - LOW) * up;
    spot(cell, dummy.position);
    // A square that is on its way down hops once.
    dummy.position.y = tall / 2 + (goal[cell] === 0 ? Math.sin(Math.PI * up) * 0.16 : 0);
    dummy.scale.set(1, tall / TALL, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    tiles.setMatrixAt(cell, dummy.matrix);
    const dark = ((cell % side) + Math.floor(cell / side)) % 2 === 1;
    tiles.setColorAt(cell, mixed.copy(dark ? wetB : wetA).lerp(dark ? sandB : sandA, up));
  };
  const settle = (_now: number, elapsed: number) => {
    let moving = false;
    for (let cell = 0; cell < side * side; cell++) {
      if (height[cell] === goal[cell]) continue;
      moving = true;
      if (wait[cell] > 0) {
        wait[cell] -= elapsed;
        continue;
      }
      const change = quick ? 1 : elapsed / OPEN_MS;
      height[cell] = goal[cell] > height[cell] ? Math.min(goal[cell], height[cell] + change) : Math.max(goal[cell], height[cell] - change);
      place(cell);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    return !moving;
  };

  const paintFaces = ({ cells }: DigData) => {
    const pen = faceCanvas.getContext("2d");
    if (!pen) return;
    const size = FACE_PIXELS / side;
    pen.clearRect(0, 0, FACE_PIXELS, FACE_PIXELS);
    cells.forEach((value, cell) => drawFace(pen, value, ((cell % side) + 0.5) * size, (Math.floor(cell / side) + 0.5) * size, size));
    faceTexture.needsUpdate = true;
  };

  const plantFlags = ({ cells }: DigData) => {
    let count = 0;
    cells.forEach((value, cell) => {
      if (value !== FLAG) return;
      spot(cell, dummy.position);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.position.y = TALL + 0.37;
      dummy.updateMatrix();
      poles.setMatrixAt(count, dummy.matrix);
      dummy.position.x += 0.2;
      dummy.position.y += 0.23;
      dummy.updateMatrix();
      cloths.setMatrixAt(count, dummy.matrix);
      count += 1;
    });
    poles.count = cloths.count = count;
    poles.instanceMatrix.needsUpdate = cloths.instanceMatrix.needsUpdate = true;
  };

  /** A new beach: the island grows with it, and the squares rise from one corner to the other. */
  const lay = (next: DigData) => {
    side = next.side;
    tiles.count = side * side;
    faces.scale.set(side, side, 1);
    const sand = side * 0.72 + 2.4;
    land.scale.set(sand, 1, sand);
    const half = side / 2 + 0.2;
    props.forEach(({ node, x, z, turn }) => {
      node.position.x = x * (half + 0.9);
      node.position.z = z * (half + 0.9);
      node.rotation.y = turn;
    });
    beams.forEach((beam, index) => {
      beam.scale.x = side + 0.7;
      beam.rotation.y = index % 2 ? Math.PI / 2 : 0;
      beam.position.set(index === 1 ? half : index === 3 ? -half : 0, 0.13, index === 0 ? half : index === 2 ? -half : 0);
    });
    tray.scale.set(side + 0.2, side + 0.2, 1);
    next.cells.forEach((value, cell) => {
      goal[cell] = value >= 0 ? 0 : 1;
      // Squares already dug (a reload in the middle of a beach) lie as they are; the others rise.
      height[cell] = quick || value >= 0 ? goal[cell] : 0;
      wait[cell] = ((cell % side) + Math.floor(cell / side)) * RISE_MS;
      place(cell);
    });
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    fit();
  };

  /** The crab jumps out of its square, snaps, and goes back under; sand flies. */
  const snap = (cell: number) => {
    if (quick) return;
    const at = spot(cell);
    const throws = Array.from({ length: 28 }, () => new Vector3(Math.random() - 0.5, 1 + Math.random(), Math.random() - 0.5).multiplyScalar(2.2));
    const grains = sandBurst.geometry.getAttribute("position") as BufferAttribute;
    const home = camera.position.clone();
    let start = 0;
    pinch.visible = sandBurst.visible = true;
    moves.add((now) => {
      start ||= now;
      const done = Math.min(1, (now - start) / CRAB_MS);
      const seconds = (now - start) / 1000;
      pinch.position.set(at.x, FACE_Y + Math.max(0, Math.sin(Math.min(1, done * 3) * Math.PI)) * 0.7 + 0.12, at.z);
      pinch.rotation.z = Math.sin(seconds * 30) * 0.25 * (1 - done);
      pinch.scale.setScalar(done < 0.8 ? 1 : (1 - done) * 5);
      throws.forEach((speed, index) => grains.setXYZ(index, at.x + speed.x * seconds, Math.max(0, 0.2 + speed.y * seconds - 4.5 * seconds * seconds), at.z + speed.z * seconds));
      grains.needsUpdate = true;
      (sandBurst.material as PointsMaterial).opacity = 1 - done;
      // The ground shakes for a moment.
      camera.position.copy(home).add(new Vector3(Math.sin(seconds * 60), 0, Math.cos(seconds * 47)).multiplyScalar(done < 0.25 ? 0.08 : 0));
      if (done >= 1) pinch.visible = sandBurst.visible = false;
      return done >= 1;
    });
  };

  /** Coloured paper over a beach that is all dug. */
  const cheer = () => {
    if (quick) return;
    const paper = confetti.geometry.getAttribute("position") as BufferAttribute;
    const starts = Array.from({ length: paper.count }, () => new Vector3((Math.random() - 0.5) * (side + 4), 4 + Math.random() * 5, (Math.random() - 0.5) * (side + 2)));
    let start = 0;
    confetti.visible = true;
    moves.add((now) => {
      start ||= now;
      const done = Math.min(1, (now - start) / CONFETTI_MS);
      starts.forEach((from, index) => paper.setXYZ(index, from.x + Math.sin(done * 9 + index) * 0.5, from.y * (1 - done) + 0.2, from.z));
      paper.needsUpdate = true;
      (confetti.material as PointsMaterial).opacity = done < 0.8 ? 1 : (1 - done) * 5;
      if (done >= 1) confetti.visible = false;
      return done >= 1;
    });
  };

  // ---- the mouse -------------------------------------------------------------------------------------------------
  const ray = new Raycaster();
  const top = new Plane(new Vector3(0, 1, 0), -TALL / 2);
  const hit = new Vector3();
  const cellAt = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    if (!side || !ray.ray.intersectPlane(top, hit)) return -1;
    const [x, y] = [Math.floor(hit.x + side / 2), Math.floor(hit.z + side / 2)];
    return x < 0 || y < 0 || x >= side || y >= side ? -1 : y * side + x;
  };
  const pick = (flag: boolean) => (event: MouseEvent) => {
    event.preventDefault();
    const cell = cellAt(event);
    if (cell >= 0) events.onPick(cell, flag);
  };
  canvas.addEventListener("click", pick(false));
  canvas.addEventListener("contextmenu", pick(true));
  canvas.addEventListener("mousemove", (event) => events.onHover(cellAt(event)));
  canvas.addEventListener("mouseleave", () => events.onHover(-1));

  let view: DigData | null = null;
  let cursor = -1;
  const aim = () => {
    ring.visible = cursor >= 0 && side > 0 && cursor < side * side;
    if (ring.visible) spot(cursor, ring.position).setY((view && view.cells[cursor] >= 0 ? LOW : TALL) + 0.06);
  };

  return {
    kind: "3d",
    setView: (next, origin) => {
      if (dead) return;
      const dug = uncovered(view, next, origin);
      const fresh = !view || view.level !== next.level || view.side !== next.side;
      const cleared = !fresh && view !== null && view.left > 0 && next.left === 0;
      view = next;
      if (fresh) lay(next);
      for (const { cell, ring: rings } of dug) {
        goal[cell] = 0;
        wait[cell] = rings * RING_MS;
        if (next.cells[cell] === CRAB) snap(cell);
      }
      paintFaces(next);
      plantFlags(next);
      aim();
      if (cleared) cheer();
      moves.add(settle);
      draw();
    },
    setCursor: (cell) => {
      if (dead) return;
      cursor = cell;
      aim();
      draw();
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
