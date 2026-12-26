// Fire, smoke, spray and splinters: little balls that fly, grow or shrink and are gone. All of them are one draw call.
import { Color, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, Object3D, Vector3 } from "three";

const MOST = 260;
const FALL = 5.2;

type Puff = { at: Vector3; go: Vector3; heavy: number; age: number; life: number; from: number; to: number; color: Color };
export type PuffLook = { color: string; speed: number; up: number; life: number; from: number; to: number; /** 1 falls like water, 0 floats, below 0 rises. */ heavy: number };

export function puffs() {
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshBasicMaterial(), MOST);
  mesh.frustumCulled = false;
  mesh.count = 0;
  let list: Puff[] = [];
  const spot = new Object3D();
  const spread = () => Math.random() * 2 - 1;
  return {
    mesh,
    busy: () => list.length > 0,
    throw: (at: Vector3, count: number, look: PuffLook) => {
      for (let index = 0; index < count && list.length < MOST; index++) {
        const go = new Vector3(spread() * look.speed, look.up * (0.35 + Math.random() * 0.65), spread() * look.speed);
        list.push({ at: at.clone().addScaledVector(go, 0.02), go, heavy: look.heavy, age: 0, life: look.life * (0.6 + Math.random() * 0.4), from: look.from * (0.7 + Math.random() * 0.6), to: look.to * (0.7 + Math.random() * 0.6), color: new Color(look.color) });
      }
    },
    /** `step` in seconds. */
    move: (step: number) => {
      list = list.filter((puff) => (puff.age += step) < puff.life && puff.at.y > -0.3);
      list.forEach((puff, index) => {
        puff.go.y -= puff.heavy * FALL * step;
        puff.at.addScaledVector(puff.go, step);
        const done = puff.age / puff.life;
        // Shrinks to nothing at the end, so no blending is needed.
        spot.position.copy(puff.at);
        spot.scale.setScalar((puff.from + (puff.to - puff.from) * done) * Math.min(1, (1 - done) * 3));
        spot.updateMatrix();
        mesh.setMatrixAt(index, spot.matrix);
        mesh.setColorAt(index, puff.color);
      });
      mesh.count = list.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}
