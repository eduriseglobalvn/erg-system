import type * as Gql from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest, type GraphQlPortal } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import { getCurrentElearningViewerSession, viewerAccountPortal } from "@/platform/auth/api/elearning-viewer-session";
import ChatDocument from "./chat.graphql?raw";

// Every call takes the caller's portal: students "elearning", teachers "lms", support staff "lcms".

/** `link` and the support `context` are JSON objects that travel as text. */
export type ChatJson = Record<string, unknown>;
export type ChatMessage = Omit<Gql.ElearningChatMessageFieldsFragment, "link"> & { link: ChatJson | null };
export type ChatConversation = Omit<Gql.ElearningChatConversationFieldsFragment, "lastMessage"> & { lastMessage: ChatMessage | null };
export type ChatReport = Omit<Gql.ElearningChatReportFieldsFragment, "message"> & { message: ChatMessage };
export type ChatReportPerson = Gql.ElearningChatReportPersonFieldsFragment;
export type ChatSanction = Gql.ElearningChatSanctionFieldsFragment;
export type ChatReportDetail = Omit<Gql.ElearningChatReportDetailQuery["elearning"]["chatReport"], "report" | "context"> & { report: ChatReport; context: ChatMessage[] };
export type ChatBannedWords = Gql.ElearningChatBannedWordsQuery["elearning"]["chatBannedWords"];
export type ChatContact = Gql.ElearningChatContactsQuery["elearning"]["chatContacts"][number];
export type ChatSupportStaff = Gql.ElearningChatSupportStaffQuery["elearning"]["chatSupportStaff"][number];
export type ChatSupportMember = Gql.ElearningChatSupportMembersQuery["elearning"]["chatSupportMembers"][number];
export type ChatPeerLock = Gql.ElearningChatPeerLocksQuery["elearning"]["chatPeerLocks"][number];
export type ChatSupportFilter = { status?: string; assigneeUserId?: string; cursor?: string };

export const chatKeys = {
  conversations: (kind?: string) => ["chat", "conversations", kind ?? "all"] as const,
  messages: (id: string) => ["chat", "messages", id] as const,
  contacts: ["chat", "contacts"] as const,
  unread: ["chat", "unread"] as const,
  supportQueue: (filter: ChatSupportFilter) => ["chat", "support", filter] as const,
  supportStaff: ["chat", "supportStaff"] as const,
  supportMembers: ["chat", "supportMembers"] as const,
  reports: ["chat", "reports"] as const,
  peerLocks: (admin: boolean, schoolId?: string) => ["chat", "peerLocks", admin, schoolId ?? null] as const,
  sanctions: (activeOnly: boolean) => ["chat", "sanctions", activeOnly] as const,
  bannedWords: ["chat", "bannedWords"] as const,
};

type Call = { operationName: string; variables: Record<string, unknown>; signal?: AbortSignal };

/** Runs one operation and returns the value at `keys`, rejecting a response where `ok` fails on it. */
async function request<T>(portal: GraphQlPortal, call: Call, keys: string[], ok: (value: unknown) => boolean): Promise<T> {
  const response = await graphQlRequest<unknown, Record<string, unknown>>({
    ...call, portal, query: ChatDocument, tenantId: getDefaultTenantId(),
  });
  const read = (data: unknown) => keys.reduce<unknown>((value, key) => (isObject(value) ? value[key] : undefined), data);
  return read(validateResponse(response, (data): data is unknown => ok(read(data)), keys.join("."))) as T;
}

/** The portal holding a learner's token: their own session, or the staff portal they signed in through (/login). */
export const studentChatPortal = (): GraphQlPortal => viewerAccountPortal(getCurrentElearningViewerSession()) ?? "elearning";

const isList = (value: unknown) => Array.isArray(value) && value.every(isObject);
const isBoolean = (value: unknown) => typeof value === "boolean";
const tenant = () => ({ tenantId: getDefaultTenantId() });

function parseJson(text: string | null | undefined): ChatJson | null {
  if (!text) return null;
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

const toMessage = (message: Gql.ElearningChatMessageFieldsFragment): ChatMessage => ({ ...message, link: parseJson(message.link) });
const toConversation = (conversation: Gql.ElearningChatConversationFieldsFragment): ChatConversation => ({
  ...conversation,
  lastMessage: conversation.lastMessage ? toMessage(conversation.lastMessage) : null,
});
const toReport = (report: Gql.ElearningChatReportFieldsFragment): ChatReport => ({ ...report, message: toMessage(report.message) });

export async function loadConversations(portal: GraphQlPortal, page: { kind?: string; cursor?: string } = {}, signal?: AbortSignal) {
  const list = await request<Gql.ElearningChatConversationFieldsFragment[]>(portal,
    { operationName: "ElearningChatConversations", signal, variables: { ...tenant(), ...page } }, ["elearning", "chatConversations"], isList);
  return list.map(toConversation);
}

export async function loadMessages(portal: GraphQlPortal, conversationId: string, page: { before?: string; limit?: number } = {}, signal?: AbortSignal) {
  const list = await request<Gql.ElearningChatMessageFieldsFragment[]>(portal,
    { operationName: "ElearningChatMessages", signal, variables: { ...tenant(), conversationId, ...page } }, ["elearning", "chatMessages"], isList);
  return list.map(toMessage);
}

export function loadContacts(portal: GraphQlPortal, signal?: AbortSignal) {
  return request<ChatContact[]>(portal,
    { operationName: "ElearningChatContacts", signal, variables: tenant() }, ["elearning", "chatContacts"], isList);
}

export function loadUnreadCount(portal: GraphQlPortal, signal?: AbortSignal) {
  return request<number>(portal,
    { operationName: "ElearningChatUnreadCount", signal, variables: tenant() }, ["elearning", "chatUnreadCount"], (v) => typeof v === "number");
}

export async function loadSupportQueue(portal: GraphQlPortal, filter: ChatSupportFilter = {}, signal?: AbortSignal) {
  const list = await request<Gql.ElearningChatConversationFieldsFragment[]>(portal,
    { operationName: "ElearningChatSupportQueue", signal, variables: { ...tenant(), ...filter } }, ["elearning", "chatSupportQueue"], isList);
  return list.map(toConversation);
}

export async function loadReports(portal: GraphQlPortal, unresolvedOnly = true, signal?: AbortSignal) {
  const list = await request<Gql.ElearningChatReportFieldsFragment[]>(portal,
    { operationName: "ElearningChatReports", signal, variables: { ...tenant(), unresolvedOnly } }, ["elearning", "chatReports"], isList);
  // One row per message: handling it settles every report about it.
  const seen = new Set<string>();
  return list.filter((report) => !seen.has(report.message.id) && seen.add(report.message.id)).map(toReport);
}

export async function loadReport(portal: GraphQlPortal, reportId: string, signal?: AbortSignal): Promise<ChatReportDetail> {
  const detail = await request<Gql.ElearningChatReportDetailQuery["elearning"]["chatReport"]>(portal,
    { operationName: "ElearningChatReportDetail", signal, variables: { ...tenant(), reportId } }, ["elearning", "chatReport"],
    (v) => isObject(v) && isObject(v.report) && isList(v.context) && isList(v.people) && isList(v.history) && Array.isArray(v.actions));
  return { ...detail, report: toReport(detail.report), context: detail.context.map(toMessage) };
}

/** Support staff only: device information of a ticket. */
export async function loadSupportContext(portal: GraphQlPortal, conversationId: string, signal?: AbortSignal) {
  return parseJson(await request<string | null>(portal,
    { operationName: "ElearningChatSupportContext", signal, variables: { ...tenant(), conversationId } }, ["elearning", "chatSupportContext"],
    (v) => v === null || typeof v === "string"));
}

export function loadSupportStaff(portal: GraphQlPortal, signal?: AbortSignal) {
  return request<ChatSupportStaff[]>(portal,
    { operationName: "ElearningChatSupportStaff", signal, variables: tenant() }, ["elearning", "chatSupportStaff"], isList);
}

/** Admins only: everyone whose role allows IT support, and whether they are listed as «IT hỗ trợ». */
export function loadSupportMembers(portal: GraphQlPortal, signal?: AbortSignal) {
  return request<ChatSupportMember[]>(portal,
    { operationName: "ElearningChatSupportMembers", signal, variables: tenant() }, ["elearning", "chatSupportMembers"], isList);
}

export function setSupportMember(portal: GraphQlPortal, userId: string, listed: boolean) {
  return request<boolean>(portal,
    { operationName: "ElearningChatSetSupportMember", variables: { input: { ...tenant(), userId, listed } } }, ["chatSetSupportMember"], isBoolean);
}

export function loadMyPresenceHidden(portal: GraphQlPortal, signal?: AbortSignal) {
  return request<boolean>(portal,
    { operationName: "ElearningChatMyPresenceHidden", signal, variables: tenant() }, ["elearning", "chatMyPresenceHidden"], isBoolean);
}

/** Where students may not message each other: the teacher's own classes, or (admin) the system, its schools and the locked classes, or every class of `schoolId`. */
export function loadPeerLocks(portal: GraphQlPortal, admin: boolean, signal?: AbortSignal, schoolId?: string) {
  return request<ChatPeerLock[]>(portal,
    { operationName: "ElearningChatPeerLocks", signal, variables: { ...tenant(), admin, schoolId } }, ["elearning", "chatPeerLocks"], isList);
}

export function setPeerLock(portal: GraphQlPortal, scope: string, scopeId: string, locked: boolean) {
  return request<boolean>(portal,
    { operationName: "ElearningChatSetPeerLock", variables: { input: { ...tenant(), scope, scopeId, locked } } }, ["chatSetPeerLock"], isBoolean);
}

export async function openDirect(portal: GraphQlPortal, userId: string) {
  return toConversation(await request(portal,
    { operationName: "ElearningChatOpenDirect", variables: { input: { ...tenant(), userId } } }, ["chatOpenDirect"], isObject));
}

export async function createSupport(portal: GraphQlPortal, input: { body?: string; attachmentIds?: string[]; context?: ChatJson; idempotencyKey: string }) {
  const context = input.context && JSON.stringify(input.context);
  return toConversation(await request(portal,
    { operationName: "ElearningChatCreateSupport", variables: { input: { ...tenant(), ...input, context } } }, ["chatCreateSupport"], isObject));
}

export async function sendMessage(portal: GraphQlPortal, input: { conversationId: string; body?: string; attachmentIds?: string[]; link?: ChatJson; idempotencyKey: string }) {
  const link = input.link && JSON.stringify(input.link);
  return toMessage(await request(portal,
    { operationName: "ElearningChatSend", variables: { input: { ...tenant(), ...input, link } } }, ["chatSend"], isObject));
}

export function markRead(portal: GraphQlPortal, conversationId: string, messageId: string) {
  return request<boolean>(portal,
    { operationName: "ElearningChatMarkRead", variables: { input: { ...tenant(), conversationId, messageId } } }, ["chatMarkRead"], isBoolean);
}

/** One reaction per user and message; an empty `emoji` removes it. */
export async function reactToMessage(portal: GraphQlPortal, messageId: string, emoji: string) {
  return toMessage(await request(portal,
    { operationName: "ElearningChatReact", variables: { input: { ...tenant(), messageId, emoji } } }, ["chatReact"], isObject));
}

/** A group of me and at least two of my contacts; I own it. */
export async function createGroup(portal: GraphQlPortal, title: string, memberIds: string[]) {
  return toConversation(await request(portal,
    { operationName: "ElearningChatCreateGroup", variables: { input: { ...tenant(), title, memberIds } } }, ["chatCreateGroup"], isObject));
}

/** The owner renames, adds and removes; removing myself leaves the group (the result is then null). */
export async function updateGroup(portal: GraphQlPortal, input: { conversationId: string; title?: string; addUserIds?: string[]; removeUserIds?: string[] }) {
  const updated = await request<Gql.ElearningChatConversationFieldsFragment | null>(portal,
    { operationName: "ElearningChatUpdateGroup", variables: { input: { ...tenant(), ...input } } }, ["chatUpdateGroup"], (value) => value === null || isObject(value));
  return updated ? toConversation(updated) : null;
}

export function reportMessage(portal: GraphQlPortal, messageId: string, reason: string) {
  return request<boolean>(portal,
    { operationName: "ElearningChatReportMessage", variables: { input: { ...tenant(), messageId, reason } } }, ["chatReport"], isBoolean);
}

/** An omitted status or assigneeUserId is left alone; a blank assigneeUserId unassigns. */
export async function updateSupport(portal: GraphQlPortal, input: { conversationId: string; status?: string; assigneeUserId?: string }) {
  return toConversation(await request(portal,
    { operationName: "ElearningChatUpdateSupport", variables: { input: { ...tenant(), ...input } } }, ["chatUpdateSupport"], isObject));
}

/** `action`: one of the report's own `actions`; `days` only with LOCK. */
export function handleReport(portal: GraphQlPortal, input: { reportId: string; action: string; days?: number; note?: string }) {
  return request<boolean>(portal,
    { operationName: "ElearningChatHandleReport", variables: { input: { ...tenant(), ...input } } }, ["chatHandleReport"], isBoolean);
}

/** The locks in force, or the newest 100 of everything done about reported messages. */
export function loadSanctions(portal: GraphQlPortal, activeOnly: boolean, signal?: AbortSignal) {
  return request<ChatSanction[]>(portal,
    { operationName: "ElearningChatSanctions", signal, variables: { ...tenant(), activeOnly } }, ["elearning", "chatSanctions"], isList);
}

export function liftLock(portal: GraphQlPortal, sanctionId: string) {
  return request<boolean>(portal,
    { operationName: "ElearningChatLiftLock", variables: { input: { ...tenant(), sanctionId } } }, ["chatLiftLock"], isBoolean);
}

const isBannedWords = (value: unknown) => isObject(value) && Array.isArray(value.words);

export function loadBannedWords(portal: GraphQlPortal, signal?: AbortSignal) {
  return request<ChatBannedWords>(portal,
    { operationName: "ElearningChatBannedWords", signal, variables: tenant() }, ["elearning", "chatBannedWords"], isBannedWords);
}

/** Only the parts given change. */
export function updateBannedWords(portal: GraphQlPortal, change: { add?: string[]; remove?: string; mode?: string }) {
  return request<ChatBannedWords>(portal,
    { operationName: "ElearningChatUpdateBannedWords", variables: { input: { ...tenant(), ...change } } }, ["chatUpdateBannedWords"], isBannedWords);
}

export function setPresenceHidden(portal: GraphQlPortal, hidden: boolean) {
  return request<boolean>(portal,
    { operationName: "ElearningChatSetPresenceHidden", variables: { input: { ...tenant(), hidden } } }, ["chatSetPresenceHidden"], isBoolean);
}
