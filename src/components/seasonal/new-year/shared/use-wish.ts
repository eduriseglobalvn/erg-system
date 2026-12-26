import { useEffect, useRef } from "react";

import { canMove } from "./motion";

/**
 * "Gửi lời chúc": `start` plays the theme's animation and returns its undo, or null when it cannot.
 * onWish follows after `ms`, at once when nothing plays; clicks while it plays are ignored.
 */
export function useWish(onWish?: () => void) {
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);
  return (ms: number, start: () => (() => void) | null) => {
    if (stop.current) return;
    const undo = canMove() ? start() : null;
    if (!undo) return onWish?.();
    const timer = setTimeout(() => {
      stop.current?.();
      onWish?.();
    }, ms);
    stop.current = () => {
      clearTimeout(timer);
      undo();
      stop.current = undefined;
    };
  };
}
