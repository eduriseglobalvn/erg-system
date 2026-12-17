import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRealtimeClient, toWebSocketUrl, type RealtimeStatus } from "@/lib/realtime/realtime-client";

class FakeSocket {
  static OPEN = 1;
  static instances: FakeSocket[] = [];
  readyState = 0;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  url: string;
  protocols: string[] | undefined;
  constructor(url: string, protocols?: string[]) {
    this.url = url;
    this.protocols = protocols;
    FakeSocket.instances.push(this);
  }
  send(data: string) { this.sent.push(data); }
  close() { this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.(); }
  drop() { this.readyState = 3; this.onclose?.(); }
  receive(frame: object | string) { this.onmessage?.({ data: typeof frame === "string" ? frame : JSON.stringify(frame) }); }
  frames() { return this.sent.map((raw) => JSON.parse(raw)); }
}

const last = () => FakeSocket.instances.at(-1)!;

function setup() {
  const client = createRealtimeClient({
    url: "wss://x/ws",
    WebSocketImpl: FakeSocket as unknown as typeof WebSocket,
    backoffMs: () => 100,
    pingMs: 1000,
  });
  const statuses: [RealtimeStatus, number][] = [];
  const frames: unknown[] = [];
  let closed = 0;
  const sub = client.subscribe("game:r1", {
    onFrame: (frame) => frames.push(frame),
    onStatus: (status, attempt) => statuses.push([status, attempt]),
    onClosed: () => { closed += 1; },
    subscribeData: () => ({ lastSeq: 7 }),
  });
  return { client, sub, statuses, frames, closed: () => closed };
}

describe("realtime client", () => {
  beforeEach(() => { FakeSocket.instances = []; vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());

  it("builds a ws url from the api base", () => {
    expect(toWebSocketUrl("https://api.erg.edu.vn/", "/ws")).toBe("wss://api.erg.edu.vn/ws");
    expect(toWebSocketUrl("http://localhost:3001", "/ws")).toBe("ws://localhost:3001/ws");
  });

  it("shares one socket, routes frames by topic and re-subscribes after a drop", () => {
    const { client, frames, statuses } = setup();
    const other: unknown[] = [];
    client.subscribe("attempt:a1", { onFrame: (frame) => other.push(frame) });
    expect(FakeSocket.instances).toHaveLength(1);
    last().open();
    expect(last().frames()).toEqual([
      { op: "sub", topic: "game:r1", data: { lastSeq: 7 } },
      { op: "sub", topic: "attempt:a1", data: {} },
    ]);
    last().receive({ topic: "game:r1", type: "room.lobby", seq: 8, data: {} });
    last().receive({ topic: "attempt:a1", type: "deadline", data: { deadlineAt: null } });
    last().receive({ op: "pong" });
    last().receive("not json");
    expect(frames).toHaveLength(1);
    expect(other).toHaveLength(1);

    vi.advanceTimersByTime(1000);
    expect(last().frames().at(-1)).toEqual({ op: "ping" });

    last().drop();
    expect(statuses.at(-1)).toEqual(["reconnecting", 1]);
    vi.advanceTimersByTime(100);
    expect(FakeSocket.instances).toHaveLength(2);
    last().open();
    expect(statuses.at(-1)).toEqual(["open", 0]);
    expect(last().frames().map((frame) => frame.topic)).toEqual(["game:r1", "attempt:a1"]);
  });

  it("turns failed after 5 retries, keeps retrying slowly, and retryNow connects at once", () => {
    const { client, statuses } = setup();
    for (let round = 0; round < 6; round += 1) {
      last().drop();
      vi.advanceTimersByTime(100);
    }
    expect(statuses.at(-1)?.[0]).toBe("failed");
    expect(FakeSocket.instances).toHaveLength(6); // first connect + 5 quick retries
    vi.advanceTimersByTime(30_000);
    expect(FakeSocket.instances).toHaveLength(7);
    client.retryNow();
    expect(FakeSocket.instances).toHaveLength(8);
    expect(statuses.at(-1)).toEqual(["connecting", 0]);
  });

  it("a server close ends only that topic; the last unsubscribe closes the socket", () => {
    const { client, sub, closed } = setup();
    const other = client.subscribe("attempt:a1", { onFrame: () => {} });
    last().open();
    expect(sub.send("next", {})).toBe(true);
    expect(last().frames().at(-1)).toEqual({ op: "msg", topic: "game:r1", type: "next", data: {} });

    last().receive({ op: "closed", topic: "game:r1" });
    expect(closed()).toBe(1);
    expect(sub.send("next", {})).toBe(false);
    other.unsubscribe();
    expect(last().frames().at(-1)).toEqual({ op: "unsub", topic: "attempt:a1" });
    expect(last().readyState).toBe(3);
    last().onclose?.();
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(1);
  });

  it("drops a silent socket on the next ping tick and reconnects", () => {
    const { statuses } = setup();
    last().open();
    vi.advanceTimersByTime(1000); // ping sent, nothing comes back
    expect(last().frames().at(-1)).toEqual({ op: "ping" });
    vi.advanceTimersByTime(1000);
    expect(last().readyState).toBe(3);
    expect(statuses.at(-1)).toEqual(["reconnecting", 1]);
    vi.advanceTimersByTime(100);
    expect(FakeSocket.instances).toHaveLength(2);
  });

  it("keeps a socket that answers", () => {
    setup();
    last().open();
    for (let tick = 0; tick < 3; tick += 1) {
      vi.advanceTimersByTime(1000);
      last().receive({ op: "pong" });
    }
    expect(FakeSocket.instances).toHaveLength(1);
    expect(last().readyState).toBe(1);
  });

  it("asks for fresh subprotocols on every connect and opens one socket while it waits", async () => {
    let calls = 0;
    const client = createRealtimeClient({
      url: "wss://x/ws",
      WebSocketImpl: FakeSocket as unknown as typeof WebSocket,
      backoffMs: () => 100,
      protocols: async () => ["erg", `bearer.t${++calls}`],
    });
    client.subscribe("progress:a1", { onFrame: () => {} });
    client.subscribe("attempt:a1", { onFrame: () => {} });
    await vi.runAllTicks();
    await Promise.resolve();
    expect(FakeSocket.instances).toHaveLength(1);
    expect(last().protocols).toEqual(["erg", "bearer.t1"]);
    last().open();
    last().drop();
    vi.advanceTimersByTime(100);
    await Promise.resolve();
    await Promise.resolve();
    expect(FakeSocket.instances).toHaveLength(2);
    expect(last().protocols).toEqual(["erg", "bearer.t2"]);
  });

  it("asks for a new token once when the server refuses the socket, not on every retry", async () => {
    const asked: boolean[] = [];
    const client = createRealtimeClient({
      url: "wss://x/ws",
      WebSocketImpl: FakeSocket as unknown as typeof WebSocket,
      backoffMs: () => 100,
      protocols: async (refused) => { asked.push(refused); return ["erg", "bearer.t"]; },
    });
    client.subscribe("game:r1", { onFrame: () => {} });
    const refuse = async () => { await Promise.resolve(); await Promise.resolve(); last().drop(); vi.advanceTimersByTime(100); };
    await refuse();
    await refuse();
    await refuse();
    expect(asked).toEqual([false, true, false, false]);
    await Promise.resolve();
    await Promise.resolve();
    last().open(); // got in: a later drop of an open socket is not a refusal
    last().drop();
    vi.advanceTimersByTime(100);
    expect(asked.at(-1)).toBe(false);
  });
});
