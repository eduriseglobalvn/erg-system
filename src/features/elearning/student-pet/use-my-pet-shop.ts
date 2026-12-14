import { useQuery } from "@tanstack/react-query";

import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyWallet, studentWalletKeys } from "@/features/elearning/student-pet/api/student-wallet-api";

/** The student's PET and xu for the shop menu; shares its cache with PetGate. `pet` is undefined while PET is off. */
export function useMyPetShop(accountId: string | undefined) {
  // shortcut: also hide the shop on the admin PET switch (`paused`) once that field reaches main (PR #219).
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId ?? ""), queryFn: ({ signal }) => loadMyPet(signal), enabled: Boolean(accountId) });
  const wallet = useQuery({ queryKey: studentWalletKeys.mine(accountId ?? ""), queryFn: ({ signal }) => loadMyWallet(signal), enabled: Boolean(pet.data) });
  return { pet: pet.data ?? undefined, coins: pet.data ? wallet.data?.coins ?? 0 : undefined };
}
