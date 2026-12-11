import type {
  ElearningMyThemeQuery,
  ElearningMyThemeQueryVariables,
  ElearningSetMyThemeMutation,
  ElearningSetMyThemeMutationVariables,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import ThemeDocument from "./student-theme.graphql?raw";

export const studentThemeKeys = {
  mine: (accountId: string) => ["student-theme", accountId] as const,
};

const base = () => ({ portal: "elearning" as const, query: ThemeDocument, tenantId: getDefaultTenantId() });

/** The colour scheme stored on the account; "light" when the student never picked one. */
export async function loadMyTheme(signal?: AbortSignal): Promise<string> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyThemeQuery, ElearningMyThemeQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyTheme", signal, variables: { tenantId } });
  return validateResponse(response, (v): v is ElearningMyThemeQuery => isObject(v) && isObject(v.elearning) && typeof v.elearning.myTheme === "string", "elearning.my-theme").elearning.myTheme;
}

export async function saveMyTheme(theme: string): Promise<string> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningSetMyThemeMutation, ElearningSetMyThemeMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningSetMyTheme", variables: { tenantId, theme },
  });
  return validateResponse(response, (v): v is ElearningSetMyThemeMutation => isObject(v) && typeof v.setMyTheme === "string", "elearning.set-my-theme").setMyTheme;
}
