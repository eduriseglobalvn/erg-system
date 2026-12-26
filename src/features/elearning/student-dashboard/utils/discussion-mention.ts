import { foldSearchText } from "@/domain/formatters/search-text";

/** Someone the writer may tag with "@": a classmate, a teacher, or a student of the class. */
export type MentionPerson = {
  id: string;
  name: string;
  note?: string;
  /** The reader: their "@name" is highlighted, but they are never suggested or sent. */
  self?: boolean;
};

const MAX_SUGGESTIONS = 6;

/** The "@text" being typed at the end of the draft, or null when the draft does not end in one. */
export function trailingMentionQuery(text: string) {
  const match = /(?:^|\s)@([^@\n]{0,30})$/u.exec(text);
  return match ? match[1] : null;
}

export function suggestMentions(text: string, people: readonly MentionPerson[]) {
  const query = trailingMentionQuery(text);
  if (query === null) return [];
  const needle = foldSearchText(query);
  return people.filter((person) => !person.self && foldSearchText(person.name).includes(needle)).slice(0, MAX_SUGGESTIONS);
}

/** Replaces the trailing "@text" with the person's full name. */
export function applyMention(text: string, person: MentionPerson) {
  return `${text.replace(/@[^@\n]{0,30}$/u, "")}@${person.name} `;
}

/** Ids of the people whose "@name" is still in the text when it is sent. */
// shortcut: two people with the same name are both notified; store ids in the draft if that becomes a problem.
export function mentionedIds(text: string, people: readonly MentionPerson[]) {
  return [...new Set(people.filter((person) => !person.self && text.includes(`@${person.name}`)).map((person) => person.id))];
}
