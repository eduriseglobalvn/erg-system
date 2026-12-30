import type {
  ElearningBuyPetEggMutation,
  ElearningBuyPetEggMutationVariables,
  ElearningIncubatePetEggMutation,
  ElearningIncubatePetEggMutationVariables,
  ElearningOpenPetEggMutation,
  ElearningOpenPetEggMutationVariables,
  ElearningSwapPetsMutation,
  ElearningSwapPetsMutationVariables,
  ElearningReleaseRestingPetMutation,
  ElearningReleaseRestingPetMutationVariables,
  ElearningChoosePetMutation,
  ElearningChoosePetMutationVariables,
  ElearningFeedPetMutation,
  ElearningFeedPetMutationVariables,
  ElearningMyPetQuery,
  ElearningMyPetQueryVariables,
  PetEggFieldsFragment,
  StudentPetFieldsFragment,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import PetDocument from "./student-pet.graphql?raw";
import { takeEarly } from "@/lib/query-head-start";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

export type StudentPet = StudentPetFieldsFragment;
export type PetEgg = PetEggFieldsFragment;
export type PetEvent = StudentPet["recent"][number];

export const studentPetKeys = {
  root: ["student-pet"] as const,
  mine: (accountId: string) => ["student-pet", accountId] as const,
};

const base = () => ({ portal: "elearning" as const, query: PetDocument, tenantId: getDefaultTenantId() });

export const MY_PET_HEAD_START = "student-pet";

export async function loadMyPet(signal?: AbortSignal): Promise<StudentPet> {
  const early = takeEarly<StudentPet>(MY_PET_HEAD_START, getCurrentElearningViewerSession()?.id);
  if (early) return early;
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyPetQuery, ElearningMyPetQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyPet", signal, variables: { tenantId } });
  return validateResponse(response, (v): v is ElearningMyPetQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.myPet), "elearning.my-pet").elearning.myPet;
}

/** Once, after the hatch; species null opens the egg and the server draws one (only after the first pick). */
export async function choosePet(species: string | null, name: string | null): Promise<StudentPet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningChoosePetMutation, ElearningChoosePetMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningChoosePet", variables: { tenantId, species, name },
  });
  return validateResponse(response, (v): v is ElearningChoosePetMutation => isObject(v) && isObject(v.choosePet), "elearning.choose-pet").choosePet;
}

/** One seed: +25 fullness, no growth; rejected when full or out of seeds. */
export async function feedPet(): Promise<StudentPet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningFeedPetMutation, ElearningFeedPetMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningFeedPet", variables: { tenantId },
  });
  return validateResponse(response, (v): v is ElearningFeedPetMutation => isObject(v) && isObject(v.feedPet), "elearning.feed-pet").feedPet;
}

/** An egg on sale (EGG_OFFERS keys); rejected when the egg slots are full or the wallet is short. */
export async function buyPetEgg(offer: string): Promise<PetEgg> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningBuyPetEggMutation, ElearningBuyPetEggMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningBuyPetEgg", variables: { tenantId, offer },
  });
  return validateResponse(response, (v): v is ElearningBuyPetEggMutation => isObject(v) && isObject(v.buyPetEgg), "elearning.buyPetEgg").buyPetEgg;
}

/** This egg takes the correct answers from now on; rejected while the companion is still an egg. */
export async function incubatePetEgg(eggId: string): Promise<StudentPet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningIncubatePetEggMutation, ElearningIncubatePetEggMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningIncubatePetEgg", variables: { tenantId, eggId },
  });
  return validateResponse(response, (v): v is ElearningIncubatePetEggMutation => isObject(v) && isObject(v.incubatePetEgg), "elearning.incubatePetEgg").incubatePetEgg;
}

/** Hatches a full egg into the resting place, which must be free. */
export async function openPetEgg(eggId: string, name: string | null): Promise<StudentPet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningOpenPetEggMutation, ElearningOpenPetEggMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningOpenPetEgg", variables: { tenantId, eggId, name },
  });
  return validateResponse(response, (v): v is ElearningOpenPetEggMutation => isObject(v) && isObject(v.openPetEgg), "elearning.openPetEgg").openPetEgg;
}

/** The companion and the resting PET change places. */
export async function swapPets(): Promise<StudentPet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningSwapPetsMutation, ElearningSwapPetsMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningSwapPets", variables: { tenantId },
  });
  return validateResponse(response, (v): v is ElearningSwapPetsMutation => isObject(v) && isObject(v.swapPets), "elearning.swapPets").swapPets;
}

/** Lets the resting PET go for good. */
export async function releaseRestingPet(): Promise<StudentPet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningReleaseRestingPetMutation, ElearningReleaseRestingPetMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningReleaseRestingPet", variables: { tenantId },
  });
  return validateResponse(response, (v): v is ElearningReleaseRestingPetMutation => isObject(v) && isObject(v.releaseRestingPet), "elearning.releaseRestingPet").releaseRestingPet;
}
