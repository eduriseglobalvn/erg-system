// The 3D scene of one shop picture; runs in the page that bake-shop.mjs opens.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { loadModel } from "/src/features/elearning/student-pet/pet-stage-3d.ts";

const plastic = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, ...more });
const add = (group, geometry, material, place = () => {}) => {
  const mesh = new THREE.Mesh(geometry, material);
  place(mesh);
  group.add(mesh);
  return mesh;
};

function star(outer, inner) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  return shape;
}

const BUILD = {
  coin() {
    const g = new THREE.Group();
    const gold = plastic("#FFB81F", { metalness: 0.25, roughness: 0.3 });
    const deep = plastic("#F08C00", { metalness: 0.2, roughness: 0.4 });
    const light = plastic("#FFE27A", { metalness: 0.1, roughness: 0.3 });
    const upright = (m) => { m.rotation.x = Math.PI / 2; };
    add(g, new THREE.CylinderGeometry(1, 1, 0.26, 64), deep, upright);
    add(g, new THREE.TorusGeometry(0.92, 0.15, 24, 64), gold);
    const s = new THREE.ExtrudeGeometry(star(0.56, 0.27), { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 5 });
    add(g, s, light, (m) => { m.position.z = 0.12; });
    return g;
  },
  gem() {
    const g = new THREE.Group();
    const top = new THREE.CylinderGeometry(0.62, 1, 0.42, 8, 1).translate(0, 0.21, 0);
    const bottom = new THREE.ConeGeometry(1, 1.15, 8, 1).rotateX(Math.PI).translate(0, -0.575, 0);
    const paint = (geometry, shades) => {
      const flat = geometry.toNonIndexed();
      const n = flat.getAttribute("position").count;
      const colors = [];
      for (let i = 0; i < n; i++) new THREE.Color(shades[Math.floor(i / 3) % shades.length]).toArray(colors, i * 3);
      flat.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      flat.computeVertexNormals();
      return flat;
    };
    const glass = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, flatShading: true });
    add(g, paint(top, ["#7FE3FF", "#7FE3FF", "#B9F2FF", "#B9F2FF", "#4FC6FA", "#4FC6FA"]), glass);
    add(g, paint(bottom, ["#1FA2F0", "#46BFFA", "#1488DA", "#2FB0F5"]), glass);
    return g;
  },
  seed() {
    const g = new THREE.Group();
    const shape = new THREE.SphereGeometry(1, 48, 32);
    const p = shape.getAttribute("position");
    const colors = [];
    const dark = new THREE.Color("#5B3416");
    const pale = new THREE.Color("#F6DDB0");
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      // A drop: narrow at the top, with pale stripes.
      const w = 0.7 * Math.pow(Math.max(0, (1 - y) / 2), 0.42) * (y < -0.4 ? 1 : 1);
      const angle = Math.atan2(p.getZ(i), p.getX(i));
      const r = Math.hypot(p.getX(i), p.getZ(i));
      const k = r ? Math.min(1, w * 1.15) : 0;
      p.setXYZ(i, p.getX(i) * k, y * 1.15, p.getZ(i) * k * 0.62);
      (Math.cos(angle * 8) > 0.45 ? pale : dark).toArray(colors, i * 3);
    }
    shape.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    shape.computeVertexNormals();
    const material = plastic("#FFFFFF", { vertexColors: true });
    add(g, shape, material, (m) => { m.rotation.z = -0.35; });
    return g;
  },
  food() {
    const g = new THREE.Group();
    const line = [[0, 0], [0.8, 0], [0.95, 0.06], [1.12, 0.62], [1.14, 0.7], [1.06, 0.74], [0.98, 0.68], [0.86, 0.3], [0, 0.26]].map(([x, y]) => new THREE.Vector2(x, y));
    add(g, new THREE.LatheGeometry(line, 72), plastic("#FF6B5E"));
    add(g, new THREE.TorusGeometry(1.08, 0.055, 16, 72), plastic("#FFFFFF"), (m) => { m.rotation.x = Math.PI / 2; m.position.y = 0.72; });
    // A paw on the front.
    const white = plastic("#FFF3E2");
    const paw = [[0, 0.29, 0.13], [-0.17, 0.44, 0.062], [-0.06, 0.51, 0.066], [0.07, 0.51, 0.066], [0.18, 0.44, 0.062]];
    for (const [x, y, r] of paw) {
      const at = 0.985 + (y - 0.06) * 0.3;
      add(g, new THREE.SphereGeometry(r, 24, 16), white, (m) => { m.position.set(x, y, Math.sqrt(at * at - x * x)); m.scale.z = 0.45; });
    }
    const colours = ["#D98B3A", "#B96A22", "#F0AE5A"].map((c) => plastic(c, { roughness: 0.55, clearcoat: 0.2 }));
    let i = 0;
    for (const [ring, count, y] of [[0.82, 15, 0.72], [0.55, 10, 0.88], [0.28, 6, 1.02], [0, 1, 1.12]]) {
      for (let k = 0; k < count; k++, i++) {
        const a = (k / count) * Math.PI * 2 + ring * 3;
        add(g, new THREE.SphereGeometry(0.2, 24, 16), colours[i % 3], (m) => { m.position.set(Math.cos(a) * ring, y, Math.sin(a) * ring); m.scale.set(1, 0.8, 1.15); m.rotation.y = a * 2; });
      }
    }
    return g;
  },
};

async function wearable(key, from) {
  const model = await loadModel(from);
  const root = clone(model.gltf.scene);
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.visible = o.material.name.startsWith(`wear_${key}_`);
    if (!o.visible) return;
    parts.push(o);
    o.frustumCulled = false;
    o.material = o.material.clone();
    o.material.side = THREE.DoubleSide;
  });
  root.updateMatrixWorld(true);
  root.userData.parts = parts;
  return root;
}

/** One picture as a base64 PNG, the thing filling 88% of the frame. */
export async function draw(key, from, [side, up], size) {
  const subject = BUILD[key] ? BUILD[key]() : await wearable(key, from);
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight("#FFFFFF", 1.1);
  sun.position.set(-2, 4, 5);
  scene.add(sun, subject);
  subject.updateMatrixWorld(true);
  // Fit the camera to the points themselves: a bounding box leaves a slanted thing small and off centre.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
  camera.rotation.set(-THREE.MathUtils.degToRad(up), THREE.MathUtils.degToRad(side), 0, "YXZ");
  camera.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const meshes = subject.userData.parts ?? [];
  if (!meshes.length) subject.traverse((o) => o.isMesh && meshes.push(o));
  for (const mesh of meshes) {
    const count = mesh.geometry.getAttribute("position").count;
    for (let i = 0; i < count; i++) box.expandByPoint(mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
  }
  const half = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) / 2 / 0.88;
  const [x, y] = [(box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2];
  Object.assign(camera, { left: x - half, right: x + half, top: y + half, bottom: y - half });
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const png = renderer.domElement.toDataURL("image/png").split(",")[1];
  renderer.dispose();
  renderer.forceContextLoss();
  return png;
}
