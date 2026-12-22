import { useEffect, useRef } from "react";

/** Scrolls a message list to its end when the newest message (or the number of typing lines) changes. */
export function useScrollToNewest(id: string | undefined, count = 0) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [id, count]);
  return scroller;
}
