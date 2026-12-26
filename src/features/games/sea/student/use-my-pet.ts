import { useQuery } from "@tanstack/react-query";

import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

/** "species:level" of the student's own PET; empty while it is an egg, or for somebody without one. */
export function useMyPet(): string {
  const { portal, accountId = "" } = getAuthScope();
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: portal === "elearning" && Boolean(accountId), retry: false }).data;
  return pet?.hatched && pet.species ? `${pet.species}:${pet.stage}` : "";
}
