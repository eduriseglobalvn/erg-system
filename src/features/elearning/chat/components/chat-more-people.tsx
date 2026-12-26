import { useState, type ReactNode } from "react";
import Button from "@mui/material/Button";

const PAGE = 30;

/** A teacher of many classes has hundreds of contacts: drawing them all at once froze the page, so they come 30 at a time. */
export function ChatMorePeople<T>({ people, render }: { people: readonly T[]; render: (person: T) => ReactNode }) {
  const [shown, setShown] = useState(PAGE);
  const rest = people.length - shown;
  return (
    <>
      {people.slice(0, shown).map(render)}
      {rest > 0 ? <Button fullWidth onClick={() => setShown(shown + PAGE)} size="small" variant="text">{`Xem thêm (còn ${rest})`}</Button> : null}
    </>
  );
}
