// A student's PET in place of the knight: its 3D model is drawn once into a sheet with the knight's frames, so the
// game moves it exactly like the knight and pays nothing more per frame. Looks only: the body that gets hit is the same.
import { PET_SPECIES, STAGE_COUNT } from "@/features/elearning/student-pet/pet-model";
import type { ArtBox } from "@/features/games/climb/engine/climb-skins";
import type { Stage, View } from "@/features/games/stage";

/** "species:level", the way it is kept and sent to roped mates. */
export type PetLook = string;

/** null for anything that is not a PET this LMS knows: the value comes from storage or from another student's browser. */
export function readPetLook(value: unknown): { species: string; level: number } | null {
  if (typeof value !== "string") return null;
  const [species, level] = value.split(":");
  const no = Number(level);
  if (!PET_SPECIES.some((known) => known.key === species) || !Number.isInteger(no) || no < 1 || no > STAGE_COUNT) return null;
  return { species, level: no };
}

const COLUMNS = 8;
const spread = (clip: string, count: number) => Array.from({ length: count }, (_, i) => ({ clip, at: i / count }));
/** The knight's sheet, frame for frame (climb-knight.ts): 0-11 run, 12-19 idle, 20-21 rise, 22 apex, 23-24 fall, 25 land. */
export const PET_SHOTS = [...spread("run", 12), ...spread("idle", 8), ...[0.25, 0.32, 0.5, 0.64, 0.72, 0.9].map((at) => ({ clip: "jump", at }))];

/** Puts the PET on the sprite once its sheet is drawn; the knight stays where WebGL or the model is missing. */
export async function wearPet(stage: Stage, sprite: View, look: PetLook, frame: ArtBox) {
  const pet = readPetLook(look);
  if (!pet) return;
  const key = `pet-${look}`;
  try {
    if (!stage.has(key)) {
      const { bakePetSheet } = await import("@/features/elearning/student-pet/pet-stage-3d");
      const sheet = await bakePetSheet(pet.species, pet.level, frame, PET_SHOTS, COLUMNS);
      if (!sheet || stage.closed) return;
      if (!stage.has(key)) stage.paint(key, sheet.width, sheet.height, (context) => context.drawImage(sheet, 0, 0), { w: frame.w, h: frame.h });
    }
    sprite.setTexture(stage.picture(key)).setTint(0xffffff);
  } catch (error) {
    console.warn("Climb: the PET did not load, the knight stays", error);
  }
}
