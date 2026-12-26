import { useRef, useState } from "react";

/** Runs one task at a time. The ref is the synchronous guard: state alone would let a second tap through before the next render. */
export function useSingleFlight() {
  const runningRef = useRef(false);
  const [running, setRunning] = useState(false);
  const run = async (task: () => Promise<void>) => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    try {
      await task();
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  };
  return { run, running };
}
