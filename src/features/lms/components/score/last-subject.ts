const storageKey = (accountId: string, classId: string) => `erg.gradebook.subject.${accountId}.${classId}`;

/** The subject the teacher last opened this class's score sheet with, so a reload shows the same saved notes. */
export function readLastSubject(accountId: string, classId?: string) {
  if (!classId) return "";
  try {
    return window.localStorage.getItem(storageKey(accountId, classId)) ?? "";
  } catch {
    return "";
  }
}

export function writeLastSubject(accountId: string, classId: string | undefined, subjectId: string) {
  if (!classId) return;
  try {
    window.localStorage.setItem(storageKey(accountId, classId), subjectId);
  } catch {
    // Private mode or a full disk: the teacher picks the subject again next time.
  }
}
