// Which PET a student climbs as, kept on this computer between rooms.
import { readPetLook, type PetLook } from "@/features/games/climb/engine/climb-pet";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

const key = () => `erg.climb.pet.${getAuthScope().accountId ?? ""}`;

/** undefined: the knight. */
export function chosenPet(): PetLook | undefined {
  try {
    const kept = localStorage.getItem(key());
    return readPetLook(kept) ? (kept ?? undefined) : undefined;
  } catch {
    return undefined;
  }
}

// shortcut: the choice is trusted from this browser, so an edited storage shows a PET the student does not own (looks only); have the game server check it once PETs give any advantage.
export function keepPet(look: PetLook | null) {
  try {
    if (look) localStorage.setItem(key(), look);
    else localStorage.removeItem(key());
  } catch {
    // Private mode: the choice lasts for this page only.
  }
}
