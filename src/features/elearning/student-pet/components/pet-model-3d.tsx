import { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import { AnimationMixer, Box3, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { PetMotion } from "@/features/elearning/student-pet/pet-model";

const BASE = `${import.meta.env.BASE_URL}pets3d`;
/** Species and stages that have a 3D model in public/pets3d/<species>/s<stage>/<motion>.glb, with the motions exported. */
const MODELS: Record<string, Partial<Record<number, readonly PetMotion[]>>> = { gautrucdo: { 4: ["idle", "happy", "fast"] } };

export const hasPetModel = (species: string | null, stage: number) => Boolean(species && MODELS[species]?.[stage]);

type Props = { species: string; stage: number; size: number; motion: PetMotion; still?: boolean; onError: () => void };

/**
 * The PET as a 3D model that plays one motion (#366). One model file per motion, about 0.4 MB, loaded when shown.
 * A motion without a model plays "idle". When WebGL or the file fails, `onError` lets the caller draw the 2D art.
 * shortcut: worn items are not drawn here, the caller keeps the 2D art for a dressed PET; attach item models to the head node when they exist.
 */
export default function PetModel3D({ species, stage, size, motion, still = false, onError }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const failed = useRef(onError);
  useEffect(() => {
    failed.current = onError;
  });
  const file = MODELS[species]?.[stage]?.includes(motion) ? motion : "idle";

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      failed.current();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size);
    el.appendChild(renderer.domElement);
    const scene = new Scene();
    scene.add(new HemisphereLight(0xffffff, 0xb8b0a8, 2.2));
    const sun = new DirectionalLight(0xffffff, 2.4);
    sun.position.set(2, 4, 5);
    scene.add(sun);
    const camera = new PerspectiveCamera(28, 1, 0.1, 100);
    let mixer: AnimationMixer | null = null;
    let frame = 0;
    let last = performance.now();
    let gone = false;
    const draw = (now: number) => {
      mixer?.update((now - last) / 1000);
      last = now;
      renderer.render(scene, camera);
      if (!still) frame = requestAnimationFrame(draw);
    };
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
      `${BASE}/${species}/s${stage}/${file}.glb`,
      (gltf) => {
        if (gone) return;
        scene.add(gltf.scene);
        // Frame the whole model from the front, a little from above, like the 2D art.
        const box = new Box3().setFromObject(gltf.scene);
        const centre = box.getCenter(new Vector3());
        const reach = box.getSize(new Vector3()).length() / 2;
        camera.position.set(centre.x, centre.y + reach * 0.35, centre.z + reach / Math.tan((camera.fov * Math.PI) / 360) * 0.95);
        camera.lookAt(centre);
        if (gltf.animations[0]) {
          mixer = new AnimationMixer(gltf.scene);
          mixer.clipAction(gltf.animations[0]).play();
        }
        last = performance.now();
        frame = requestAnimationFrame(draw);
      },
      undefined,
      () => failed.current(),
    );
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [species, stage, file, size, still]);

  return <Box ref={host} role="img" aria-label="PET của bạn" sx={{ width: size, height: size, flex: "none", "& canvas": { display: "block" } }} />;
}
