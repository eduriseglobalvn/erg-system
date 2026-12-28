import { useSyncExternalStore } from "react";

import { PUNCH_REMINDER_ATTRIBUTE, QUIZ_ACTIVE_ATTRIBUTE } from "./push-floating-model";

/** One stable subscribe and read per attribute on <html>. */
function htmlFlag(name: string) {
  const subscribe = (onChange: () => void) => {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributeFilter: [name], attributes: true });
    return () => observer.disconnect();
  };
  const read = () => document.documentElement.hasAttribute(name);
  return () => useSyncExternalStore(subscribe, read);
}

/** True while a quiz is on screen: popups and prompts wait for it to close. */
export const useQuizActive = htmlFlag(QUIZ_ACTIVE_ATTRIBUTE);

/** True while the punch reminder popup is up. */
export const usePunchReminderOpen = htmlFlag(PUNCH_REMINDER_ATTRIBUTE);
