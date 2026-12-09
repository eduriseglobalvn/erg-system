import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { QuizPlayerPhase } from "@/features/lcms/quiz/player/player-shell-props";
import {
  EMPTY_INTEGRITY_COUNTERS,
  UNIFORM_CLICK_WINDOW,
  buildIntegrityEvent,
  countFastAnswers,
  hasUniformIntervals,
} from "./quiz-integrity-model";

const GUARD_KEY = "ergQuizBackGuard";
// StrictMode and quick remounts: the guard entry is dropped only when no session is mounted any more.
let mountedGuards = 0;

function isGuardState(state: unknown) {
  return typeof state === "object" && state !== null && (state as Record<string, unknown>)[GUARD_KEY] === true;
}

/** Same URL, one more history entry; keeps TanStack Router's index/key so its back/forward math stays right. */
function pushGuard() {
  const state = (window.history.state ?? {}) as Record<string, unknown>;
  const index = typeof state.__TSR_index === "number" ? state.__TSR_index + 1 : 1;
  const key = Math.random().toString(36).slice(2, 10);
  window.history.pushState({ ...state, __TSR_index: index, key, __TSR_key: key, [GUARD_KEY]: true }, "");
}

/**
 * Student quiz session only (BUG-030, BUG-036): the phone/browser Back button and integrity signals.
 * - Back while taking asks "Thoát bài làm?"; before start or after submit it goes to `onLeave` (student home).
 * - Counts leaving the page, blocked pastes, script clicks, too-fast answers and machine-regular clicks;
 *   `submitEvents` hands them to the final submit as one client event.
 */
export function useQuizIntegrityGuard(onLeave: () => void) {
  const areaRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<QuizPlayerPhase>("welcome");
  const countersRef = useRef({ ...EMPTY_INTEGRITY_COUNTERS });
  const clickTimesRef = useRef<number[]>([]);
  const answerTimesRef = useRef<number[]>([]);
  const answeredRef = useRef(new Set<string>());
  const eventIdRef = useRef("");
  const onLeaveRef = useRef(onLeave);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    onLeaveRef.current = onLeave;
  });

  // Back button: the quiz is a view of the student home, not a URL, so without an entry of its own Back left the portal.
  useEffect(() => {
    mountedGuards += 1;
    if (!isGuardState(window.history.state)) pushGuard();
    const onPopState = () => {
      if (isGuardState(window.history.state)) return;
      if (phaseRef.current === "taking") setConfirmLeave(true);
      else onLeaveRef.current();
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      mountedGuards -= 1;
      window.removeEventListener("popstate", onPopState);
      // Left through the in-app button: drop the unused guard entry so the next Back is not a no-op.
      window.setTimeout(() => {
        if (mountedGuards === 0 && isGuardState(window.history.state)) window.history.back();
      }, 0);
    };
  }, []);

  // Leaving the page: a tab switch fires blur and visibilitychange together, so one "away" period counts once.
  useEffect(() => {
    let away = false;
    const leave = () => {
      if (phaseRef.current !== "taking" || away) return;
      away = true;
      countersRef.current.focusLostCount += 1;
    };
    const returnToQuiz = () => {
      if (!away) return;
      away = false;
      toast.warning(`Bạn vừa rời khỏi bài làm (${countersRef.current.focusLostCount} lần)`);
    };
    // Focus moving into an embedded video (iframe) blurs the window too; that is not leaving.
    const onBlur = () => window.setTimeout(() => {
      if (document.activeElement?.tagName !== "IFRAME") leave();
    }, 0);
    const onVisibility = () => (document.visibilityState === "hidden" ? leave() : returnToQuiz());
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", returnToQuiz);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", returnToQuiz);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Copy, cut, paste and the context menu are off inside the player; typing into answer boxes still works.
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const block = (event: Event) => event.preventDefault();
    const onPaste = (event: Event) => {
      event.preventDefault();
      if (phaseRef.current === "taking") countersRef.current.pasteBlockedCount += 1;
    };
    const onClick = (event: MouseEvent) => {
      if (phaseRef.current !== "taking") return;
      if (!event.isTrusted) {
        countersRef.current.untrustedClickCount += 1;
        return;
      }
      clickTimesRef.current = [...clickTimesRef.current, event.timeStamp].slice(-UNIFORM_CLICK_WINDOW);
      if (hasUniformIntervals(clickTimesRef.current)) countersRef.current.uniformClickCount += 1;
    };
    area.addEventListener("copy", block);
    area.addEventListener("cut", block);
    area.addEventListener("contextmenu", block);
    area.addEventListener("paste", onPaste);
    area.addEventListener("click", onClick, true);
    return () => {
      area.removeEventListener("copy", block);
      area.removeEventListener("cut", block);
      area.removeEventListener("contextmenu", block);
      area.removeEventListener("paste", onPaste);
      area.removeEventListener("click", onClick, true);
    };
  }, []);

  const onPhaseChange = useCallback((phase: QuizPlayerPhase) => {
    phaseRef.current = phase;
  }, []);

  // Only the first answer of each question is timed: changing one's mind on a question is not answering fast.
  const onAnswer = useCallback((questionId: string) => {
    if (phaseRef.current !== "taking" || answeredRef.current.has(questionId)) return;
    answeredRef.current.add(questionId);
    answerTimesRef.current.push(Date.now());
    countersRef.current.fastAnswerCount = countFastAnswers(answerTimesRef.current);
  }, []);

  // One id per session: a retried submit re-sends the same event and the backend de-duplicates it.
  const submitEvents = useCallback(() => {
    if (!eventIdRef.current) eventIdRef.current = `integrity-${Date.now().toString(36)}`;
    return [buildIntegrityEvent(countersRef.current, eventIdRef.current, new Date().toISOString())];
  }, []);

  const stay = useCallback(() => {
    setConfirmLeave(false);
    pushGuard(); // inside the tap, so browsers that skip entries pushed without a user gesture keep this one
  }, []);

  const leave = useCallback(() => {
    setConfirmLeave(false);
    onLeaveRef.current();
  }, []);

  return { areaRef, confirmLeave, leave, onAnswer, onPhaseChange, stay, submitEvents };
}
