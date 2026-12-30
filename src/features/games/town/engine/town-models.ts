// The small models drawn over the photo of the board: the three buildings and the cage of detention
// (public/games/town/*.glb, built by scene.py), the signs with the rent, soft shadows and coins.
import {
  CanvasTexture, type Color, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D, PlaneGeometry, Shape, ShapeGeometry, Path,
  Sprite, SpriteMaterial, SRGBColorSpace,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { roundedBox } from "@/features/games/town/engine/town-draw";

/** Height of each building, for the sign above it. */
export const HOUSE_HEIGHTS = [0.82, 0.89, 1.83] as const;

export const townModel = (name: string) => new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}games/town/${name}.glb`).then((gltf) => gltf.scene as Object3D);

/** A copy of a building with its roof in the owner's colour. It shares the model's shapes: free only its materials. */
export function roofed(template: Object3D, color: Color) {
  const copy = template.clone(true);
  copy.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    child.userData.shared = true;
    const material = (child.material as MeshStandardMaterial).clone();
    if (material.name.startsWith("roof")) material.color.copy(color);
    child.material = material;
  });
  return copy;
}

function painted(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  const context = canvas.getContext("2d");
  if (context) paint(context);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** A small sign over a building: the coins a visitor pays there. Always drawn over what stands in front of it. */
export function rentTag(rent: number) {
  const map = painted(176, 72, (context) => {
    context.fillStyle = "#16244a";
    context.strokeStyle = "#ffd95a";
    context.lineWidth = 5;
    roundedBox(context, 4, 4, 168, 64, 30);
    context.fill();
    context.stroke();
    context.fillStyle = "#ffffff";
    context.font = '700 40px "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif';
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(rent), 88, 39);
  });
  const tag = new Sprite(new SpriteMaterial({ map, depthTest: false, toneMapped: false }));
  tag.scale.set(0.72, 0.295, 1);
  tag.renderOrder = 3;
  return tag;
}

/** The frame around a square somebody owns. */
export function ownedFrame(color: Color) {
  const [out, inner] = [0.485, 0.42];
  const shape = new Shape().moveTo(-out, -out).lineTo(out, -out).lineTo(out, out).lineTo(-out, out).closePath();
  shape.holes.push(new Path().moveTo(-inner, -inner).lineTo(-inner, inner).lineTo(inner, inner).lineTo(inner, -inner).closePath());
  const frame = new Mesh(new ShapeGeometry(shape), new MeshBasicMaterial({ color, toneMapped: false }));
  frame.rotation.x = -Math.PI / 2;
  return frame;
}

/** A soft dark spot under a thing: the photo's light throws no shadow of what is drawn over it. */
export function softShadow(size: number) {
  const map = painted(64, 64, (context) => {
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, "rgba(10,18,36,.55)");
    fade.addColorStop(0.55, "rgba(10,18,36,.3)");
    fade.addColorStop(1, "rgba(10,18,36,0)");
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
  });
  const spot = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  spot.rotation.x = -Math.PI / 2;
  // Away from the photo's sun, which stands in front on the left.
  spot.position.set(size * 0.09, 0.004, -size * 0.09);
  spot.renderOrder = 1;
  return spot;
}

export function coin() {
  const made = new Mesh(new CylinderGeometry(0.15, 0.15, 0.05, 16), new MeshStandardMaterial({ color: "#ffc93c", metalness: 0.35, roughness: 0.35, emissive: "#7a4d00" }));
  made.rotation.x = Math.PI / 3;
  return made;
}
