import type {
  CreateSupportTicketInput,
  ElearningCreateSupportTicketMutation,
  ElearningCreateSupportTicketMutationVariables,
  ElearningReplySupportTicketMutation,
  ElearningReplySupportTicketMutationVariables,
  ElearningSetSupportTicketDoneMutation,
  ElearningSetSupportTicketDoneMutationVariables,
  ElearningSupportTicketsQuery,
  ElearningSupportTicketsQueryVariables,
} from "@/lib/api/generated/graphql";
import { graphQlRequest, type GraphQlPortal } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import SupportTicketsDocument from "./support-tickets.graphql?raw";

export type SupportTicket = ElearningSupportTicketsQuery["elearning"]["supportTickets"][number];
export type SupportTicketKind = "HOW_TO" | "XP" | "BUG";
export type NewSupportTicket = CreateSupportTicketInput & { kind: SupportTicketKind };

/** Teachers ("lms") read their own tickets, the support staff ("lcms") every ticket. */
export const supportTicketKeys = { list: (portal: GraphQlPortal) => ["support-tickets", portal] as const };

export async function loadSupportTickets(portal: GraphQlPortal, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningSupportTicketsQuery, ElearningSupportTicketsQueryVariables & Record<string, unknown>>({
    operationName: "ElearningSupportTickets",
    portal,
    query: SupportTicketsDocument,
    signal,
    variables: { mine: portal !== "lcms" },
  });
  return validateResponse(response, (value): value is ElearningSupportTicketsQuery =>
    isObject(value) && isObject(value.elearning) && Array.isArray(value.elearning.supportTickets),
  "elearning.support-tickets").elearning.supportTickets;
}

export function createSupportTicket(input: NewSupportTicket) {
  return graphQlRequest<ElearningCreateSupportTicketMutation, ElearningCreateSupportTicketMutationVariables & Record<string, unknown>>({
    operationName: "ElearningCreateSupportTicket", portal: "lms", query: SupportTicketsDocument, variables: { input },
  });
}

export function replySupportTicket(portal: GraphQlPortal, ticketId: string, body: string) {
  return graphQlRequest<ElearningReplySupportTicketMutation, ElearningReplySupportTicketMutationVariables & Record<string, unknown>>({
    operationName: "ElearningReplySupportTicket", portal, query: SupportTicketsDocument, variables: { body, ticketId },
  });
}

export function setSupportTicketDone(ticketId: string, done: boolean) {
  return graphQlRequest<ElearningSetSupportTicketDoneMutation, ElearningSetSupportTicketDoneMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetSupportTicketDone", portal: "lcms", query: SupportTicketsDocument, variables: { done, ticketId },
  });
}
