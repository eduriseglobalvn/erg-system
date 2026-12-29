import { useState } from "react";

export type Page<T> = { index: number; items: T[]; setIndex: (index: number) => void; size: number; total: number };

/** One page of a list. It goes back to the start when `resetKey` changes and never points past the end. */
export function usePage<T>(list: ReadonlyArray<T>, size: number, resetKey = ""): Page<T> {
  const [state, setState] = useState({ index: 0, key: resetKey });
  const wanted = state.key === resetKey ? state.index : 0;
  const index = Math.min(wanted, Math.max(0, Math.ceil(list.length / size) - 1));
  return {
    index,
    items: list.slice(index * size, (index + 1) * size),
    setIndex: (next) => setState({ index: next, key: resetKey }),
    size,
    total: list.length,
  };
}
