import { useCallback, useEffect, useRef, useState } from "react";

/** Whether a scroll area still has something below its edge: the menu on a 768px-high screen hid its last entries with no sign of them. */
export function useMoreBelow() {
  const scroller = useRef<HTMLDivElement | null>(null);
  const content = useRef<HTMLDivElement | null>(null);
  const [more, setMore] = useState(false);
  const look = useCallback(() => {
    const el = scroller.current;
    if (el) setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 8);
  }, []);
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(look);
    for (const el of [scroller.current, content.current]) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [look]);
  const showMore = () => scroller.current?.scrollTo({ behavior: "smooth", top: scroller.current.scrollHeight });
  return { content, look, more, scroller, showMore };
}
