import { useEffect, useRef } from "react";

/**
 * Scrolls a message list to its end when the newest message (or the number of typing lines) changes, and keeps it
 * there while pictures load and grow the list, unless the reader has scrolled up.
 */
export function useScrollToNewest(id: string | undefined, count = 0) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = scroller.current;
    if (!list) return;
    let atEnd = true;
    let lastTop = 0;
    const toEnd = () => {
      list.scrollTop = list.scrollHeight;
      lastTop = list.scrollTop;
    };
    const onScroll = () => {
      // A growing list never lowers scrollTop, so only the reader does.
      if (list.scrollHeight - list.scrollTop - list.clientHeight < 8) atEnd = true;
      else if (list.scrollTop < lastTop) atEnd = false;
      lastTop = list.scrollTop;
    };
    const onLoad = () => {
      if (atEnd) toEnd();
    };
    toEnd();
    list.addEventListener("scroll", onScroll, { passive: true });
    list.addEventListener("load", onLoad, true); // an image's load event does not bubble
    return () => {
      list.removeEventListener("scroll", onScroll);
      list.removeEventListener("load", onLoad, true);
    };
  }, [id, count]);
  return scroller;
}
