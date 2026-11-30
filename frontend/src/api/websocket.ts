import { feedUrl, getConnection, subscribeConnection } from './connection';

type WebSocketCallback = (event: { type: string; data?: any; payload?: any }) => void;

/**
 * Live event feed from the backend (/api/v1/ws/soc-feed). Follows the connection settings:
 * no socket in demo mode, reconnects when the backend changes, and backs off while it is unreachable.
 */
class SOCWebSocketClient {
  private ws: WebSocket | null = null;
  private subscribers: Set<WebSocketCallback> = new Set();
  private retryDelay = 3000;
  private retryTimer: number | undefined;

  constructor() {
    subscribeConnection(() => this.restart());
  }

  public connect() {
    if (this.ws || this.subscribers.size === 0) return;
    const connection = getConnection();
    if (connection.mode === 'demo') return;

    let socket: WebSocket;
    try {
      socket = new WebSocket(feedUrl(connection));
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = socket;

    socket.onopen = () => {
      this.retryDelay = 3000;
    };

    socket.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        this.subscribers.forEach((cb) => cb(parsed));
      } catch {
        console.warn('[SOC-WS] Non-JSON payload received:', event.data);
      }
    };

    socket.onclose = () => {
      if (this.ws !== socket) return;
      this.ws = null;
      this.scheduleRetry();
    };

    socket.onerror = () => {
      socket.close();
    };
  }

  private scheduleRetry() {
    window.clearTimeout(this.retryTimer);
    this.retryTimer = window.setTimeout(() => this.connect(), this.retryDelay);
    this.retryDelay = Math.min(this.retryDelay * 2, 30000);
  }

  private restart() {
    window.clearTimeout(this.retryTimer);
    this.retryDelay = 3000;
    const old = this.ws;
    this.ws = null;
    old?.close();
    this.connect();
  }

  public subscribe(callback: WebSocketCallback): () => void {
    this.subscribers.add(callback);
    if (!this.ws) this.connect();
    return () => {
      this.subscribers.delete(callback);
    };
  }

  public send(data: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(data);
    }
  }
}

export const socWebSocket = new SOCWebSocketClient();
