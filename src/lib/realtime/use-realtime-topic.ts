import { useEffect, useRef } from "react";

import { realtimeClient, type RealtimeFrame } from "@/lib/realtime/realtime-client";

/** Follows `topic` on the shared socket while mounted; `null` follows nothing. The latest `onFrame` is always used. */
export function useRealtimeTopic(topic: string | null, onFrame: (frame: RealtimeFrame) => void) {
  const handler = useRef(onFrame);
  useEffect(() => {
    handler.current = onFrame;
  });
  useEffect(() => {
    if (!topic) return;
    const sub = realtimeClient().subscribe(topic, { onFrame: (frame) => handler.current(frame) });
    return () => sub.unsubscribe();
  }, [topic]);
}
