export type ChatRole = "STUDENT" | "TEACHER";

/** Push notices link to `?conversation=<id>` (students also need `tab=messages`), so the selection lives in the URL. */
export function writeConversationParam(role: ChatRole, id: string | null) {
  const url = new URL(window.location.href);
  if (role === "STUDENT") url.searchParams.set("tab", "messages");
  if (id) url.searchParams.set("conversation", id);
  else url.searchParams.delete("conversation");
  window.history.replaceState(window.history.state, "", url);
}
