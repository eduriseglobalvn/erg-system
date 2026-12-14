import type {
  ElearningChoosePetMutation,
  ElearningChoosePetMutationVariables,
  ElearningFeedPetMutation,
  ElearningFeedPetMutationVariables,
  ElearningMyPetQuery,
  ElearningMyPetQueryVariables,
  StudentPetFieldsFragment,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import PetDocument from "./student-pet.graphql?raw";

export type StudentPet = StudentPetFieldsFragment;
export type PetEvent = StudentPet["recent"][number];

export const studentPetKeys = {
  root: ["student-pet"] as const,
  mine: (accountId: string) => ["student-pet", accountId] as const,
};

const base = () => ({ portal: "elearning" as const, query: PetDocument, tenantId: getDefaultTenantId() });

export async function loadMyPet(signal?: AbortSignal): Promise<StudentPet> {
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
