import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyWallet, studentWalletKeys } from "@/features/elearning/student-pet/api/student-wallet-api";

/**
 * The student's PET and xu for the shop menu; shares its cache with PetGate. `pet` is undefined while PET is off
 * or paused by admin. When the shop page is open (e.g. from `?tab=shop`) and there is no PET, `onGone` runs.
 */
export function useMyPetShop(accountId: string | undefined, shopOpen: boolean, onGone: () => void) {
  const query = useQuery({ queryKey: studentPetKeys.mine(accountId ?? ""), queryFn: ({ signal }) => loadMyPet(signal), enabled: Boolean(accountId) });
  const pet = query.data && !query.data.paused ? query.data : undefined;
  const wallet = useQuery({ queryKey: studentWalletKeys.mine(accountId ?? ""), queryFn: ({ signal }) => loadMyWallet(signal), enabled: Boolean(pet) });
  const gone = shopOpen && Boolean(accountId) && query.isFetched && !pet;
  useEffect(() => { if (gone) onGone(); }, [gone, onGone]);
  return { pet, coins: pet ? wallet.data?.coins ?? 0 : undefined };
}
