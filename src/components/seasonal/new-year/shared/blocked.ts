/* May something seasonal take the screen right now? Shared by the greeting popups and the midnight fireworks. */

const TYPING = "textarea, select, [contenteditable]:not([contenteditable='false']), input:not([type='button'], [type='submit'], [type='reset'], [type='image'], [type='checkbox'], [type='radio'])";

/** Fired when the fireworks open by themselves: a question or greeting still waiting must not follow them. */
export const EVE_LIVE = "erg:eve-live";

/** A classroom game room runs timed questions but sets no quiz mark. */
const GAME_ROOM = /^\/(student|teacher)\/games\/(?!new\/?$)[^/]+/;

/** A quiz, a game, the fireworks or another modal has the screen, or someone is typing: opening would take the focus. */
export function blocked() {
  if (document.documentElement.hasAttribute("data-erg-quiz-active") || GAME_ROOM.test(location.pathname) || document.querySelector("[data-eve-scene]")) return true;
  const focus = document.activeElement;
  if (focus?.matches(TYPING) && !focus.closest("[data-tet-greeting]")) return true;
  return [...document.querySelectorAll('[role="dialog"][aria-modal="true"], .MuiDialog-root, .MuiDrawer-modal')].some(
    (el) => !el.closest("[data-tet-greeting], .MuiModal-hidden"),
  );
}
