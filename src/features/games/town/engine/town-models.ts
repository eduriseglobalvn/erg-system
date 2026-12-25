// The ready-made models of the board (public/games/town/*.glb) and what makes it glitter: reflections, a gold trim,
// and a string of lights. Nothing here moves, so the board still draws only when the game changes.
import {
  AdditiveBlending, Box3, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PMREMGenerator, Points, PointsMaterial, Sprite, SpriteMaterial, SRGBColorSpace, type Object3D, type Scene, type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { SIDE } from "@/features/games/town/engine/town-board";

/** How far the squares and the yard stand above the table they lie on. */
export const SLAB = 0.1;
/** Width and height a bought square's building may take, by level: a stall, a classroom, a tower. */
export const BUILDING_SIZES: readonly (readonly [number, number])[] = [[0.62, 0.6], [0.66, 0.82], [0.66, 1.2]];
const LIGHT_COLORS = ["#ffd95a", "#ff8fa3", "#7fd6ff", "#b6f08a"];

const fetchLoader = () =>
  Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]).then(([{ GLTFLoader }, { MeshoptDecoder }]) =>
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  );
let loader: ReturnType<typeof fetchLoader> | null = null;
/** Loads a .glb; the loader itself is fetched on first use. Rejects when the file is missing or broken. */
export function loadGlb(url: string) {
  loader ??= fetchLoader();
  return loader.then((ready) => ready.loadAsync(url));
}
export const townModel = (name: string) => loadGlb(`${import.meta.env.BASE_URL}games/town/${name}.glb`).then((gltf) => gltf.scene);

/** Wraps a model so it stands on the ground at the centre, as large as fits in `width` by `height`. */
export function fitted(model: Object3D, width: number, height: number) {
  const box = new Box3().setFromObject(model);
  const scale = Math.min(width / Math.max(0.001, box.max.x - box.min.x, box.max.z - box.min.z), height / Math.max(0.001, box.max.y - box.min.y));
  model.scale.multiplyScalar(scale);
  model.position.set(-((box.min.x + box.max.x) / 2) * scale, -box.min.y * scale, -((box.min.z + box.max.z) / 2) * scale);
  const group = new Group();
  group.add(model);
  return group;
}

/** A copy of a white model in the owner's colour. It shares the model's shape and pictures: free only its materials. */
export function tinted(template: Object3D, color: Color) {
  const copy = template.clone(true);
  copy.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    child.userData.shared = true;
    const material = (child.material as MeshStandardMaterial).clone();
    material.color.copy(color);
    child.material = material;
  });
  return copy;
}

/** A small sign over a building: the coins a visitor pays there. Always drawn over what stands in front of it. */
export function rentTag(rent: number) {
  const sign = document.createElement("canvas");
  [sign.width, sign.height] = [176, 72];
  const context = sign.getContext("2d")!;
  context.fillStyle = "#16244a";
  context.strokeStyle = "#ffd95a";
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(4, 4, 168, 64, 30);
  context.fill();
  context.stroke();
  context.fillStyle = "#ffffff";
  context.font = '800 38px "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(`🪙 ${rent}`, 88, 39);
  const map = new CanvasTexture(sign);
  map.colorSpace = SRGBColorSpace;
  const tag = new Sprite(new SpriteMaterial({ map, depthTest: false }));
  tag.scale.set(0.74, 0.3, 1);
  tag.renderOrder = 2;
  return tag;
}

/** Soft reflections for the glossy things. Returns what to call when the board goes away. */
export function shine(renderer: WebGLRenderer, scene: Scene) {
  const maker = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = maker.fromScene(room, 0.04);
  scene.environment = target.texture;
  scene.environmentIntensity = 0.55;
  room.dispose();
  maker.dispose();
  return () => target.dispose();
}

/** The gold trim around the squares and the string of lights on the rim, each light with its glow. */
export function glitter(rim: number) {
  const group = new Group();
  const half = SIDE / 2;
  const gold = new MeshStandardMaterial({ color: "#f2c14e", metalness: 1, roughness: 0.22 });
  for (const turn of [0, 1, 2, 3]) {
    const bar = new Mesh(new BoxGeometry(SIDE + 0.16, 0.05, 0.08), gold);
    bar.position.set(0, 0.012, half + 0.04);
    const side = new Group();
    side.add(bar);
    side.rotation.y = (turn * Math.PI) / 2;
    group.add(side);
  }

  const edge = half + rim - 0.1;
  const perSide = 16;
  const spots: number[] = [];
  const colors: number[] = [];
  const bulbs = new InstancedMesh(new IcosahedronGeometry(0.06, 1), new MeshBasicMaterial(), perSide * 4);
  const place = new Matrix4();
  for (let index = 0; index < perSide * 4; index += 1) {
    const along = -edge + ((index % perSide) / perSide) * edge * 2;
    const [x, z] = [[along, edge], [edge, -along], [-along, -edge], [-edge, along]][Math.floor(index / perSide)];
    const color = new Color(LIGHT_COLORS[index % LIGHT_COLORS.length]);
    bulbs.setMatrixAt(index, place.makeTranslation(x, 0.06, z));
    bulbs.setColorAt(index, color);
    spots.push(x, 0.06, z);
    colors.push(color.r, color.g, color.b);
  }
  const halo = document.createElement("canvas");
  halo.width = halo.height = 64;
  const context = halo.getContext("2d")!;
  const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(255,255,255,0.9)");
  fade.addColorStop(0.3, "rgba(255,255,255,0.35)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = fade;
  context.fillRect(0, 0, 64, 64);
  const dots = new BufferGeometry();
  dots.setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
  dots.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  const glow = new Points(dots, new PointsMaterial({ map: new CanvasTexture(halo), size: 0.85, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  group.add(bulbs, glow);
  group.position.y = -SLAB;
  return group;
}
