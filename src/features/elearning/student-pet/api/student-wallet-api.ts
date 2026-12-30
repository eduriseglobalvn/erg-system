import type {
  ElearningBuyPetItemMutation,
  ElearningBuyPetItemMutationVariables,
  ElearningMyWalletHistoryQuery,
  ElearningMyWalletHistoryQueryVariables,
  ElearningMyWalletQuery,
  ElearningMyWalletQueryVariables,
  ElearningWearPetItemsMutation,
  ElearningWearPetItemsMutationVariables,
  StudentWalletFieldsFragment,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import WalletDocument from "./student-wallet.graphql?raw";
import { takeEarly } from "@/lib/query-head-start";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

export type StudentWallet = StudentWalletFieldsFragment;
export type WalletEvent = StudentWallet["recent"][number];

export const studentWalletKeys = {
  mine: (accountId: string) => ["student-wallet", accountId] as const,
  history: (accountId: string) => ["student-wallet", accountId, "history"] as const,
};

const base = () => ({ portal: "elearning" as const, query: WalletDocument, tenantId: getDefaultTenantId() });

export const MY_WALLET_HEAD_START = "student-wallet";

/** Coins and gems; the backend credits the hand-ins since the last read first. */
export async function loadMyWallet(signal?: AbortSignal): Promise<StudentWallet> {
  const early = takeEarly<StudentWallet>(MY_WALLET_HEAD_START, getCurrentElearningViewerSession()?.id);
  if (early) return early;
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyWalletQuery, ElearningMyWalletQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyWallet", signal, variables: { tenantId } });
  return validateResponse(response, (v): v is ElearningMyWalletQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.myWallet), "elearning.my-wallet").elearning.myWallet;
}

/** Every wallet row, newest first; loaded only when the student opens the history. */
export async function loadMyWalletHistory(signal?: AbortSignal): Promise<readonly WalletEvent[]> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyWalletHistoryQuery, ElearningMyWalletHistoryQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyWalletHistory", signal, variables: { tenantId } });
  return validateResponse(response, (v): v is ElearningMyWalletHistoryQuery => isObject(v) && isObject(v.elearning) && Array.isArray(v.elearning.myWalletHistory), "elearning.my-wallet-history").elearning.myWalletHistory;
}

/** A wearable (once) or "food"; rejected without the coins or gems. */
export async function buyPetItem(item: string): Promise<StudentWallet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningBuyPetItemMutation, ElearningBuyPetItemMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningBuyPetItem", variables: { tenantId, item },
  });
  return validateResponse(response, (v): v is ElearningBuyPetItemMutation => isObject(v) && isObject(v.buyPetItem), "elearning.buy-pet-item").buyPetItem;
}

/** The whole outfit: owned items, one per slot. */
export async function wearPetItems(items: readonly string[]): Promise<StudentWallet> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningWearPetItemsMutation, ElearningWearPetItemsMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningWearPetItems", variables: { tenantId, items: [...items] },
  });
  return validateResponse(response, (v): v is ElearningWearPetItemsMutation => isObject(v) && isObject(v.wearPetItems), "elearning.wear-pet-items").wearPetItems;
}
