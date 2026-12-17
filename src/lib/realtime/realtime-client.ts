import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { getRequestAccessToken, refreshStoredAuthSession } from "@/lib/api-client/refresh";
import { getApiBase } from "@/lib/platform";
import { resolveCurrentPortal } from "@/platform/auth/api/auth-token-storage";
import { isBffAuthEnabled } from "@/platform/auth/bff/auth-mode";

export type RealtimeStatus = "connecting" | "open" | "reconnecting" | "failed";

/** Server frame on the shared `/ws` socket: `{topic,type,data,seq?}`, or `{op:"pong"|"closed",topic?}`. */
export type RealtimeFrame = { topic?: string; type?: string; data?: unknown; seq?: number; op?: string };

export type TopicHandlers = {
  onFrame: (frame: RealtimeFrame) => void;
  /** `attempt` is the 1-based retry in flight while "reconnecting" or "failed". */
  onStatus?: (status: RealtimeStatus, attempt: number) => void;
  /** The server ended this subscription (e.g. the same user opened the room elsewhere); it is not renewed. */
  onClosed?: () => void;
  /** Sent with every `sub`, including the re-subscribe after a reconnect (games send `{lastSeq}`). */
  subscribeData?: () => unknown;
};

export type TopicSubscription = {
  /** False when the socket is not open (the caller keeps buttons locked in that case). */
  send: (type: string, data: unknown) => boolean;
  unsubscribe: () => void;
};

export type RealtimeClientOptions = {
  url: string;
  WebSocketImpl?: typeof WebSocket;
  /** Retries reported as "reconnecting" before the status turns "failed"; retrying continues slower after that. */
  maxRetries?: number;
  backoffMs?: (attempt: number) => number;
  pingMs?: number;
  /**
   * Subprotocols for each connect, read fresh every time. A browser cannot put `Authorization` on a WebSocket
   * upgrade, so the access token travels as `bearer.<token>` next to `erg` (the protocol the server answers).
   * `refused` is true once after a socket closed before it opened: the browser hides a 401, so the token may be dead.
   */
  protocols?: (refused: boolean) => Promise<string[] | undefined>;
};

export const REALTIME_MAX_RETRIES = 5;
export const REALTIME_PROTOCOL = "erg";
// Cloudflare closes a tunnel connection idle for 100 s; a ping keeps it open.
const PING_MS = 25_000;
const FAILED_RETRY_MS = 30_000;
// Random 50–100 % so a whole class does not reconnect in the same instant after a server restart.
const defaultBackoff = (attempt: number) => Math.min(500 * 2 ** (attempt - 1), 8000) * (0.5 + Math.random() / 2);

/** `https://api.x` -> `wss://api.x/ws`; a relative base (dev proxy) uses the page origin. */
export function toWebSocketUrl(apiBase: string, socketPath: string): string {
  const base = apiBase.replace(/\/+$/, "");
  return `${base.replace(/^http/i, "ws")}${socketPath}`;
}

/**
 * One WebSocket for every topic a tab follows. It opens with the first subscription, closes with the last,
 * reconnects with backoff and re-subscribes every topic after a reconnect. One handler per topic.
 */
export function createRealtimeClient(options: RealtimeClientOptions) {
  const Impl = options.WebSocketImpl ?? WebSocket;
  const maxRetries = options.maxRetries ?? REALTIME_MAX_RETRIES;
  const backoff = options.backoffMs ?? defaultBackoff;
  const topics = new Map<string, TopicHandlers>();
  let socket: WebSocket | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let attempt = 0;
  /** Sockets in a row that closed before they opened. */
  let refusals = 0;
  let status: RealtimeStatus = "connecting";
  /** Bumped by every connect/disconnect so a slow `protocols()` from an older connect is dropped. */
  let generation = 0;
  let opening = false;

  function setStatus(next: RealtimeStatus) {
    status = next;
    for (const handlers of topics.values()) handlers.onStatus?.(next, attempt);
  }

  function write(frame: object): boolean {
    if (!socket || socket.readyState !== Impl.OPEN) return false;
    socket.send(JSON.stringify(frame));
    return true;
  }

  function sub(topic: string, handlers: TopicHandlers) {
    write({ op: "sub", topic, data: handlers.subscribeData?.() ?? {} });
  }

  function stopTimers() {
    if (retryTimer) clearTimeout(retryTimer);
    if (pingTimer) clearInterval(pingTimer);
    retryTimer = null;
    pingTimer = null;
  }

  function connect() {
    setStatus(attempt === 0 ? "connecting" : status === "failed" ? "failed" : "reconnecting");
    if (!options.protocols) return open(undefined);
    const mine = ++generation;
    opening = true;
    void options
      .protocols(refusals === 1)
      .catch(() => undefined)
      .then((protocols) => {
        if (mine !== generation) return;
        opening = false;
        if (topics.size > 0) open(protocols);
      });
  }

  function open(protocols: string[] | undefined) {
    const current = protocols?.length ? new Impl(options.url, protocols) : new Impl(options.url);
    socket = current;
    let heard = true;
    let opened = false;
    current.onopen = () => {
      if (socket !== current) return;
      opened = true;
      attempt = 0;
      status = "open"; // subs go out before onStatus, so a handler may send right away
      for (const [topic, handlers] of topics) sub(topic, handlers);
      setStatus("open");
      pingTimer = setInterval(() => {
        // Nothing (not even the last pong) since the previous ping: the link is dead though no close came.
        if (!heard) {
          current.close();
          lost(current);
          return;
        }
        heard = false;
        write({ op: "ping" });
      }, options.pingMs ?? PING_MS);
    };
    current.onmessage = (event) => {
      if (socket !== current || typeof event.data !== "string") return;
      heard = true;
      let frame: RealtimeFrame;
      try {
        frame = JSON.parse(event.data) as RealtimeFrame;
      } catch {
        return; // A malformed frame must not take the page down; the next state frame re-syncs.
      }
      const handlers = frame.topic ? topics.get(frame.topic) : undefined;
      if (!handlers) return;
      if (frame.op === "closed") {
        topics.delete(frame.topic!);
        handlers.onClosed?.();
        return;
      }
      if (!frame.op) handlers.onFrame(frame);
    };
    current.onclose = () => {
      if (socket === current) refusals = opened ? 0 : refusals + 1;
      lost(current);
    };
  }

  function lost(current: WebSocket) {
    if (socket !== current) return;
    socket = null;
    stopTimers();
    if (topics.size === 0) return;
    attempt += 1;
    const failed = attempt > maxRetries;
    setStatus(failed ? "failed" : "reconnecting");
    retryTimer = setTimeout(connect, failed ? FAILED_RETRY_MS : backoff(attempt));
  }

  function disconnect() {
    stopTimers();
    generation += 1;
    opening = false;
    const current = socket;
    socket = null;
    attempt = 0;
    current?.close();
  }

  return {
    subscribe(topic: string, handlers: TopicHandlers): TopicSubscription {
      topics.set(topic, handlers);
      if (!socket && !retryTimer && !opening) connect();
      else {
        if (status === "open") sub(topic, handlers);
        handlers.onStatus?.(status, attempt);
      }
      return {
        send: (type, data) => topics.get(topic) === handlers && write({ op: "msg", topic, type, data }),
        unsubscribe() {
          if (topics.get(topic) !== handlers) return;
          topics.delete(topic);
          write({ op: "unsub", topic });
          if (topics.size === 0) disconnect();
        },
      };
    },
    /** "Thử lại ngay": restart the retry budget and connect now. */
    retryNow() {
      if (socket && socket.readyState === Impl.OPEN) return;
      disconnect();
      if (topics.size > 0) connect();
    },
  };
}

let shared: ReturnType<typeof createRealtimeClient> | null = null;

/**
 * `erg` + `bearer.<token>`: refreshed first when the stored access token expired (it lives 15 minutes), or when the
 * server just refused it: another tab of the same sign-in that refreshes ends this tab's token before its time.
 */
async function socketProtocols(refused: boolean): Promise<string[] | undefined> {
  if (isBffAuthEnabled()) return undefined; // the cookie session rides on the upgrade by itself
  const portal = resolveCurrentPortal();
  const stored = await getRequestAccessToken(portal, API_ENDPOINTS.realtime.socket, { auth: "required" });
  const token = refused && stored ? ((await refreshStoredAuthSession(portal, stored)) ?? stored) : stored;
  return token ? [REALTIME_PROTOCOL, `bearer.${token}`] : undefined;
}

/** The tab's shared socket to `/ws`, created on first use. */
export function realtimeClient() {
  if (!shared) {
    const client = createRealtimeClient({
      url: toWebSocketUrl(getApiBase(), API_ENDPOINTS.realtime.socket),
      protocols: socketProtocols,
    });
    // Back on the network: reconnect now instead of waiting out the backoff.
    window.addEventListener("online", () => client.retryNow());
    shared = client;
  }
  return shared;
}
