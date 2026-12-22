import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { vi } from "vitest";

import type { RealtimeStatus, TopicHandlers } from "@/lib/realtime/realtime-client";

/** Stands in for the shared socket: tests push frames into whatever a hook subscribed. */
export function createFakeRealtime() {
  const topics = new Map<string, TopicHandlers>();
  const send = vi.fn((_topic: string, _type: string, _data: unknown) => true);
  return {
    topics,
    send,
    client: {
      subscribe(topic: string, handlers: TopicHandlers) {
        topics.set(topic, handlers);
        return {
          send: (type: string, data: unknown) => send(topic, type, data),
          unsubscribe: () => void topics.delete(topic),
        };
      },
    },
    frame(topic: string, type: string, data: unknown) {
      act(() => topics.get(topic)?.onFrame({ topic, type, data }));
    },
    status(topic: string, status: RealtimeStatus) {
      act(() => topics.get(topic)?.onStatus?.(status, 0));
    },
  };
}

export function renderWithClient<T, P>(hook: (props: P) => T, initialProps: P, client = new QueryClient()) {
  const view = renderHook(hook, {
    initialProps,
    wrapper: ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children),
  });
  return { client, ...view };
}
