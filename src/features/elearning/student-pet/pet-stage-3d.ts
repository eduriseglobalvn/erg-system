import {
  type AnimationAction,
  AnimationMixer,
  Box3,
  type Material,
  type Mesh,
  type Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  type Texture,
  TextureLoader,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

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
};

export type PetFigureHandle = { update: (state: PetFigureState) => void; dispose: () => void };

const BASE = `${import.meta.env.BASE_URL}pets3d`;
/** Side of the shared drawing buffer in device pixels; no figure is drawn larger. */
const MAX = 512;
const FOV = 25;
const FRAME_MS = 1000 / 30;
const FADE_S = 0.25;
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

type Shared = { renderer: WebGLRenderer; env: Texture };
type Model = { gltf: GLTF; x: number; z: number; feet: number; height: number };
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

function failAll() {
  shared = null;
  for (const figure of [...figures]) figure.onFail();
}

function getShared(): Shared | null {
  if (shared !== undefined) return shared;
  try {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(1);
    renderer.setSize(MAX, MAX, false);
    renderer.setClearColor(0x000000, 0);
    renderer.setScissorTest(true);
    renderer.domElement.addEventListener("webglcontextlost", failAll);
    const pmrem = new PMREMGenerator(renderer);
    shared = { renderer, env: pmrem.fromScene(new RoomEnvironment(), 0.04).texture };
    pmrem.dispose();
  } catch {
    shared = null;
  }
  return shared;
}

const materialName = (object: Object3D) => ((object as Mesh).material as Material | undefined)?.name ?? "";

function loadModel(species: string): Promise<Model> {
  let model = models.get(species);
  if (!model) {
    const loader = new GLTFLoader();
    // The CSP has no blob: in connect-src, which the default ImageBitmapLoader needs for a file's own textures; <img> loading is allowed.
    loader.register((parser) => {
      parser.textureLoader = new TextureLoader(parser.options.manager);
      return { name: "ERG_textures_by_img" };
    });
    model = loader.loadAsync(`${BASE}/${species}.glb`).then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new Box3();
      gltf.scene.traverse((object) => {
        if (materialName(object) === "pet") box.expandByObject(object);
      });
      if (box.isEmpty()) box.setFromObject(gltf.scene);
      return { gltf, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, feet: box.min.y, height: box.max.y - box.min.y };
    });
    model.catch(() => models.delete(species));
    models.set(species, model);
  }
  return model;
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
  figure.dirty = true;
}

function draw(figure: Figure, seconds: number) {
  const gl = getShared();
  if (!gl || !figure.mixer) return;
  const side = Math.min(MAX, figure.canvas.width);
  figure.mixer.update(seconds);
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
  const elapsed = now - last;
  if (elapsed >= FRAME_MS) {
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
      figure.root = clone(model.gltf.scene);
      figure.scene.add(figure.root);
      figure.mixer = new AnimationMixer(figure.root);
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
