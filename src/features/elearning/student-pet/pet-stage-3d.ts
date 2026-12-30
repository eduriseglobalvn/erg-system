import {
  type AnimationAction,
  AnimationMixer,
  Box3,
  Color,
  Float32BufferAttribute,
  Group,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  type SkinnedMesh,
  type Texture,
  TextureLoader,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

/**
 * Draws PET models (public/pets3d/<species>.glb: one file with every motion, the wearables and, for a legendary, its effects).
 * One WebGL context for the whole page: a browser allows only a handful, and a screen can show many PETs. Each figure is
 * rendered into the shared context and copied to its own 2D canvas.
 */

export type PetFigureState = {
  species: string;
  /** Animation name in the model file. */
  clip: string;
  /** Shop item keys; a wearable's meshes use materials named wear_<key>_<colour>. */
  worn: readonly string[];
  /** 1..6: what a legendary's effects show. */
  level: number;
  /** A legendary is framed smaller, to leave room for its halo. */
  legendary: boolean;
  /** false: one frame only (lists, reduced motion). */
  animate: boolean;
  /** The way it runs across the screen: the body turns to that side. 0 or none: it faces the student. */
  turn?: -1 | 0 | 1;
};

export type PetFigureHandle = { update: (state: PetFigureState) => void; dispose: () => void };

const BASE = `${import.meta.env.BASE_URL}pets3d`;
/** Species to content hash, made by vite.config.ts. */
declare const __PET_MODEL_VERSIONS__: Record<string, string>;
/** Kept by the browser and Cloudflare for a year (deploy/nginx): the content hash gives a changed model a new address. */
export const petModelUrl = (species: string) => `${BASE}/${species}.glb?v=${__PET_MODEL_VERSIONS__[species]}`;
/** Side of the shared drawing buffer in device pixels; no figure is drawn larger. */
const MAX = 512;
const FOV = 25;
/** Time between two drawings: every frame of a 60 Hz screen, half of them on a device that cannot keep up. */
const SMOOTH_MS = 1000 / 60;
const SAVING_MS = 1000 / 30;
/** A display's frames come a little early or late; without this room a 30 fps limit skips to every third frame of a 60 Hz screen (20 fps, uneven). */
const EARLY_MS = 4;
/** The page falls behind when its frames take this long on average; it then draws less for a while, longer each time. */
const BEHIND_MS = 23;
const SAVING_FOR_MS = 15_000;
/** The graphics context of a page can be taken away (phone in the background, a 3D game opened): how often and how soon it is made again. */
const REVIVE_MS = 400;
const REVIVES = 5;
const FADE_S = 0.25;
/** A PET that runs or stands sideways looks this far off the camera. */
const SIDE_TURN = Math.PI / 3;
/** One cycle of the run while it crosses the screen, and how fast the body turns (part of the rest a second). */
const RUN_CYCLE_S = 0.46;
const TURN_RATE = 14;
/** The room light alone, no tone mapping: the textures already carry the painted shading, more light washes them out. */
const ENV_LIGHT = 0.8;
/** Part of the frame's height the body takes, and where the feet stand: the page scales a PET around that point. */
const FILL = { plain: 0.68, legendary: 0.5 };
const FEET_FROM_BOTTOM = 0.12;

/** Which meshes show, by material name: worn items; a legendary's effects by level (ground ring always, halo and the rest from 5, the burst at 6). */
export function petMeshShown(material: string, state: Pick<PetFigureState, "worn" | "level">): boolean {
  if (material.startsWith("wear_")) return state.worn.some((key) => material.startsWith(`wear_${key}_`));
  if (material.startsWith("fx_ground")) return true;
  if (material.startsWith("fx_burst")) return state.level >= 6;
  if (material.startsWith("fx_")) return state.level >= 5;
  return true;
}

/** Whether enough time has passed since the last drawing for the next one. */
export const petFrameDue = (elapsed: number, saving: boolean) => elapsed >= (saving ? SAVING_MS : SMOOTH_MS) - EARLY_MS;

type Shared = { renderer: WebGLRenderer; env: Texture };
export type Model = { gltf: GLTF; x: number; z: number; feet: number; height: number; wide: number };
type Figure = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  state: PetFigureState;
  scene: Scene;
  camera: PerspectiveCamera;
  root: Object3D | null;
  mixer: AnimationMixer | null;
  action: AnimationAction | null;
  model: Model | null;
  loading: string | null;
  visible: boolean;
  dirty: boolean;
  onReady: () => void;
  onFail: () => void;
};

let shared: Shared | null | undefined;
const models = new Map<string, Promise<Model>>();
const figures = new Set<Figure>();
let frame = 0;
let last = 0;
let lastFrame = 0;
let pace = SMOOTH_MS;
let savingUntil = 0;
let savingFor = SAVING_FOR_MS;
let revives = 0;

/** The context is gone: the still pictures stand in while a new one is made, once the page is in view again. */
function onContextLost() {
  shared?.renderer.dispose();
  shared = null;
  for (const figure of [...figures]) {
    unload(figure);
    figure.onFail();
  }
  if (revives++ < REVIVES) window.setTimeout(revive, REVIVE_MS * revives);
}

function revive() {
  if (document.hidden) {
    document.addEventListener("visibilitychange", revive, { once: true });
    return;
  }
  shared = undefined;
  const gl = getShared();
  if (!gl) return;
  for (const figure of figures) {
    figure.scene.environment = gl.env;
    load(figure);
  }
}

function getShared(): Shared | null {
  if (shared !== undefined) return shared;
  try {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(1);
    renderer.setSize(MAX, MAX, false);
    renderer.setClearColor(0x000000, 0);
    renderer.setScissorTest(true);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    const pmrem = new PMREMGenerator(renderer);
    shared = { renderer, env: pmrem.fromScene(new RoomEnvironment(), 0.04).texture };
    pmrem.dispose();
  } catch {
    shared = null;
  }
  return shared;
}

const materialName = (object: Object3D) => ((object as Mesh).material as Material | undefined)?.name ?? "";

function meshNamed(root: Object3D, material: string): Mesh | null {
  let found: Mesh | null = null;
  root.traverse((object) => {
    if (!found && (object as Mesh).isMesh && materialName(object) === material) found = object as Mesh;
  });
  return found;
}

/** The cape as drawn, in parts of the body's height: half the hem's width and how far above the feet it ends; `hem`: the part of its length that is gold. */
const CAPE = { half: 0.42, above: 0.1, hem: 0.14 };
/** On a red PET a red cape cannot be told from the body. */
const RED_SPECIES: ReadonlySet<string> = new Set(["ronglua", "phuonghoang", "gautrucdo", "ga", "cachep"]);

/** The file's cape hangs hidden behind the body: spread it to the sides and down to the legs, with a gold hem. The neck stays where it is. */
export function spreadCape(mesh: Mesh, body: Box3, species: string) {
  const material = mesh.material as MeshStandardMaterial;
  if (!material.name.startsWith("wear_cape_red")) return;
  const from = mesh.geometry.getAttribute("position");
  const box = new Box3().setFromBufferAttribute(from as Float32BufferAttribute);
  const middle = (box.min.x + box.max.x) / 2;
  const length = box.max.y - box.min.y;
  const tall = body.max.y - body.min.y;
  const flare = Math.max(0, (CAPE.half * tall) / ((box.max.x - box.min.x) / 2) - 1);
  const longer = Math.max(0, box.min.y - body.min.y - CAPE.above * tall);
  const cloth = new Color(RED_SPECIES.has(species) ? tokens.petCape.blue : tokens.petCape.red);
  const gold = new Color(tokens.petCape.gold);
  const position: number[] = [];
  const color: number[] = [];
  for (let i = 0; i < from.count; i++) {
    const down = (box.max.y - from.getY(i)) / length;
    position.push(middle + (from.getX(i) - middle) * (1 + flare * down), from.getY(i) - longer * down * down, from.getZ(i));
    (down > 1 - CAPE.hem ? gold : cloth).toArray(color, i * 3);
  }
  mesh.geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  mesh.geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  mesh.geometry.computeBoundingBox();
  mesh.geometry.computeBoundingSphere();
  material.color.setScalar(1);
  material.vertexColors = true;
}

/** The jumps rise 0.3 of a body, more than the frame has above the head: keep this part of it. The bones' z is up. */
const JUMP_KEEP = 0.55;
function lowerJump(gltf: GLTF) {
  for (const { name, values } of gltf.animations.find((c) => c.name === "jump")?.tracks ?? []) {
    if (!/^(hips|fx_\w+)\.position$/.test(name)) continue;
    for (let i = 5; i < values.length; i += 3) values[i] = Math.min(values[i], values[2] + (values[i] - values[2]) * JUMP_KEEP);
  }
}

/** The model of a species, loaded once for every screen that draws it: clone the scene, never change or dispose it. */
export function loadModel(species: string): Promise<Model> {
  let model = models.get(species);
  if (!model) {
    const loader = new GLTFLoader();
    // The CSP has no blob: in connect-src, which the default ImageBitmapLoader needs for a file's own textures; <img> loading is allowed.
    loader.register((parser) => {
      parser.textureLoader = new TextureLoader(parser.options.manager);
      return { name: "ERG_textures_by_img" };
    });
    model = loader.loadAsync(petModelUrl(species)).then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      lowerJump(gltf);
      const box = new Box3();
      gltf.scene.traverse((object) => {
        if (materialName(object) === "pet") box.expandByObject(object);
      });
      const body = meshNamed(gltf.scene, "pet");
      if (body) {
        const shape = new Box3().setFromBufferAttribute(body.geometry.getAttribute("position") as Float32BufferAttribute);
        gltf.scene.traverse((object) => {
          if ((object as Mesh).isMesh) spreadCape(object as Mesh, shape, species);
        });
      }
      if (box.isEmpty()) box.setFromObject(gltf.scene);
      return { gltf, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, feet: box.min.y, height: box.max.y - box.min.y, wide: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) };
    });
    model.catch(() => models.delete(species));
    models.set(species, model);
  }
  return model;
}

/** The model in a group that turns about the middle of its body. */
function pivotOf(root: Object3D, model: Model) {
  const pivot = new Group();
  pivot.position.set(model.x, 0, model.z);
  root.position.set(-model.x, 0, -model.z);
  pivot.add(root);
  return pivot;
}

function apply(figure: Figure) {
  const { model, root, mixer, state } = figure;
  if (!model || !root || !mixer) return;
  root.traverse((object) => {
    if ((object as Mesh).isMesh) object.visible = petMeshShown(materialName(object), state);
  });
  const view = model.height / (state.legendary ? FILL.legendary : FILL.plain);
  const y = model.feet - FEET_FROM_BOTTOM * view + view / 2;
  figure.camera.position.set(model.x, y, model.z + view / 2 / Math.tan((FOV * Math.PI) / 360));
  figure.camera.lookAt(model.x, y, model.z);
  const clip = model.gltf.animations.find((c) => c.name === state.clip) ?? model.gltf.animations.find((c) => c.name === "idle");
  const next = clip ? mixer.clipAction(clip) : null;
  if (next && next !== figure.action) {
    next.reset().play();
    if (figure.action && state.animate) figure.action.crossFadeTo(next, FADE_S, false);
    else figure.action?.stop();
    figure.action = next;
  }
  if (clip && figure.action) figure.action.timeScale = state.turn && clip.name === "run" ? clip.duration / RUN_CYCLE_S : 1;
  figure.dirty = true;
}

function draw(figure: Figure, seconds: number) {
  const gl = getShared();
  if (!gl || !figure.mixer) return;
  const side = Math.min(MAX, figure.canvas.width);
  figure.mixer.update(seconds);
  if (figure.root) figure.root.rotation.y += ((figure.state.turn ?? 0) * SIDE_TURN - figure.root.rotation.y) * Math.min(1, seconds * TURN_RATE);
  gl.renderer.setViewport(0, 0, side, side);
  gl.renderer.setScissor(0, 0, side, side);
  gl.renderer.render(figure.scene, figure.camera);
  figure.ctx.clearRect(0, 0, figure.canvas.width, figure.canvas.height);
  // The viewport starts at the buffer's bottom left, which is its last rows as an image.
  figure.ctx.drawImage(gl.renderer.domElement, 0, MAX - side, side, side, 0, 0, figure.canvas.width, figure.canvas.height);
  figure.dirty = false;
}

function tick(now: number) {
  frame = 0;
  const gap = now - lastFrame;
  lastFrame = now;
  // A longer gap is a hidden tab or a start, not a slow device.
  if (gap < 200) pace += (gap - pace) * 0.05;
  if (pace > BEHIND_MS && now > savingUntil) {
    savingUntil = now + savingFor;
    savingFor *= 2;
    pace = SMOOTH_MS;
  }
  const elapsed = now - last;
  if (petFrameDue(elapsed, now < savingUntil)) {
    last = now;
    const seconds = Math.min(elapsed / 1000, 0.1);
    for (const figure of figures) {
      if (!figure.mixer || !figure.visible) continue;
      if (figure.state.animate) draw(figure, seconds);
      else if (figure.dirty) draw(figure, 0);
    }
  }
  schedule();
}

function schedule() {
  if (!frame && [...figures].some((f) => f.mixer && (f.state.animate || f.dirty))) frame = requestAnimationFrame(tick);
}

const seen = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
  for (const entry of entries) {
    for (const figure of figures) if (figure.canvas === entry.target) figure.visible = entry.isIntersecting;
  }
  schedule();
});

function unload(figure: Figure) {
  if (figure.root) figure.scene.remove(figure.root);
  figure.mixer?.stopAllAction();
  figure.root = figure.mixer = figure.action = figure.model = null;
}

function load(figure: Figure) {
  const species = figure.state.species;
  figure.loading = species;
  loadModel(species).then(
    (model) => {
      if (!figures.has(figure) || figure.loading !== species) return;
      unload(figure);
      figure.model = model;
      const body = clone(model.gltf.scene);
      figure.root = pivotOf(body, model);
      figure.scene.add(figure.root);
      figure.mixer = new AnimationMixer(body);
      apply(figure);
      draw(figure, 0);
      figure.onReady();
      schedule();
    },
    () => {
      if (figures.has(figure) && figure.loading === species) figure.onFail();
    },
  );
}

/** Where a baked PET stands in a frame: `ox`, `oy` is the point under its feet, in pixels of the frame. */
export type PetFrameBox = { w: number; h: number; ox: number; oy: number };
/** Part of the height above the feet that the body takes; the rest is room for a jump. */
const BAKE_FILL = 0.8;

/**
 * One picture with a frame for every shot (`at`: 0..1 through the clip), `columns` frames a row, for games that draw
 * a PET as a flat sprite. A shot may say which way the PET looks (`turn`, radians: 0 at the viewer, π away); without
 * it the PET runs to the right. null without WebGL; rejects when the model does not load.
 */
export async function bakePetSheet(species: string, level: number, box: PetFrameBox, shots: readonly { clip: string; at: number; turn?: number }[], columns: number): Promise<HTMLCanvasElement | null> {
  const gl = getShared();
  if (!gl || box.w > MAX || box.h > MAX) return null;
  const model = await loadModel(species);
  const root = clone(model.gltf.scene);
  // The body alone: a legendary's halo and ground ring are made to be seen from the front and fill a small sprite with a blob.
  const body: Mesh[] = [];
  root.traverse((object) => {
    if (!(object as Mesh).isMesh) return;
    const name = materialName(object);
    object.visible = !name.startsWith("fx_") && petMeshShown(name, { worn: [], level });
    if (name === "pet") body.push(object as Mesh);
  });
  const pivot = pivotOf(root, model);
  const scene = new Scene();
  scene.environment = gl.env;
  scene.environmentIntensity = ENV_LIGHT;
  scene.add(pivot);
  // World units per pixel: as tall as the frame allows, and no wider than it.
  const unit = Math.max(model.height / (box.oy * BAKE_FILL), model.wide / (box.w * 0.94));
  const camera = new OrthographicCamera(-box.ox * unit, (box.w - box.ox) * unit, model.feet + box.oy * unit, model.feet - (box.h - box.oy) * unit, 0.05, 100);
  camera.position.set(model.x, 0, model.z + 50);
  const sheet = document.createElement("canvas");
  sheet.width = columns * box.w;
  sheet.height = Math.ceil(shots.length / columns) * box.h;
  const ctx = sheet.getContext("2d");
  if (!ctx) return null;
  const mixer = new AnimationMixer(root);
  const reach = new Box3();
  gl.renderer.setViewport(0, 0, box.w, box.h);
  gl.renderer.setScissor(0, 0, box.w, box.h);
  shots.forEach(({ clip: name, at, turn }, index) => {
    pivot.rotation.y = turn ?? SIDE_TURN; // to the right by default, so a sprite of it reads as running sideways
    const clip = model.gltf.animations.find((c) => c.name === name) ?? model.gltf.animations.find((c) => c.name === "idle");
    mixer.stopAllAction();
    if (clip) {
      mixer.clipAction(clip).play();
      mixer.setTime(at * clip.duration);
    }
    // A clip that lifts the PET off the ground (a jump) is followed up: the game moves the sprite itself, and the head stays in the frame.
    scene.updateMatrixWorld(true);
    let low = Infinity;
    for (const mesh of body) {
      if ((mesh as SkinnedMesh).isSkinnedMesh) (mesh as SkinnedMesh).computeBoundingBox();
      else mesh.geometry.computeBoundingBox();
      const bounds = (mesh as SkinnedMesh).isSkinnedMesh ? (mesh as SkinnedMesh).boundingBox : mesh.geometry.boundingBox;
      if (bounds) low = Math.min(low, reach.copy(bounds).applyMatrix4(mesh.matrixWorld).min.y);
    }
    camera.position.y = Number.isFinite(low) ? Math.max(0, low - model.feet) : 0;
    gl.renderer.render(scene, camera);
    ctx.drawImage(gl.renderer.domElement, 0, MAX - box.h, box.w, box.h, (index % columns) * box.w, Math.floor(index / columns) * box.h, box.w, box.h);
  });
  mixer.stopAllAction();
  for (const figure of figures) figure.dirty = true;
  schedule();
  return sheet;
}

/**
 * Starts drawing a PET on `canvas` (square; its width in device pixels sets the sharpness).
 * onReady: the first frame is on the canvas. onFail: no WebGL or the file did not load; the caller keeps its still image.
 */
export function mountPetFigure(canvas: HTMLCanvasElement, state: PetFigureState, onReady: () => void, onFail: () => void): PetFigureHandle | null {
  const gl = getShared();
  const ctx = canvas.getContext("2d");
  if (!gl || !ctx) {
    onFail();
    return null;
  }
  const scene = new Scene();
  scene.environment = gl.env;
  scene.environmentIntensity = ENV_LIGHT;
  const figure: Figure = { canvas, ctx, state, scene, camera: new PerspectiveCamera(FOV, 1, 0.05, 50), root: null, mixer: null, action: null, model: null, loading: null, visible: true, dirty: false, onReady, onFail };
  figures.add(figure);
  seen?.observe(canvas);
  load(figure);
  return {
    update(next) {
      const reload = next.species !== figure.state.species;
      figure.state = next;
      if (reload) load(figure);
      else apply(figure);
      schedule();
    },
    dispose() {
      figures.delete(figure);
      seen?.unobserve(canvas);
      unload(figure);
    },
  };
}
