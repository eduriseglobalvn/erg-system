import { useCallback, useEffect, useRef, useState } from "react";

import {
  realtimeClient,
  type RealtimeFrame,
  type RealtimeStatus,
  type TopicSubscription,
} from "@/lib/realtime/realtime-client";

type RealtimeTopicOptions = {
  /** Sent with every `sub`, including the re-subscribe after a reconnect. The latest getter is always used. */
  subscribeData?: () => unknown;
};

/**
 * Follows `topic` on the shared socket while mounted; `null` follows nothing. The latest `onFrame` is always used.
 * `send` posts a `msg` on the topic (false while the socket is down); `status` is the socket state for this topic.
 */
export function useRealtimeTopic(
  topic: string | null,
  onFrame: (frame: RealtimeFrame) => void,
  options?: RealtimeTopicOptions,
) {
  const handler = useRef(onFrame);
  const data = useRef(options?.subscribeData);
  const subscription = useRef<TopicSubscription | null>(null);
  const [state, setState] = useState<{ topic: string; status: RealtimeStatus } | null>(null);
  useEffect(() => {
    handler.current = onFrame;
    data.current = options?.subscribeData;
  });
  useEffect(() => {
    if (!topic) return;
    const sub = realtimeClient().subscribe(topic, {
      onFrame: (frame) => handler.current(frame),
      onStatus: (status) => setState({ topic, status }),
      subscribeData: () => data.current?.() ?? {},
    });
    subscription.current = sub;
    return () => {
      sub.unsubscribe();
      if (subscription.current === sub) subscription.current = null;
    };
  }, [topic]);
  const send = useCallback((type: string, payload: unknown) => subscription.current?.send(type, payload) ?? false, []);
  return { send, status: topic && state?.topic === topic ? state.status : null };
}
