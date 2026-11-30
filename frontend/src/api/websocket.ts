type WebSocketCallback = (event: { type: string; data?: any; payload?: any }) => void;

class SOCWebSocketClient {
  private ws: WebSocket | null = null;
  private subscribers: Set<WebSocketCallback> = new Set();
  private reconnectInterval: number = 3000;
  private isConnecting: boolean = false;

  public connect() {
    if (this.ws || this.isConnecting) return;
    this.isConnecting = true;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const configuredWsUrl = import.meta.env.VITE_WS_URL;
    const wsUrl = configuredWsUrl
      ? configuredWsUrl
      : `${protocol}//${window.location.host}/ws/soc-feed`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('[SOC-WS] Connected to live telemetry stream');
        this.isConnecting = false;
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          this.subscribers.forEach((cb) => cb(parsed));
        } catch (e) {
          console.warn('[SOC-WS] Non-JSON payload received:', event.data);
        }
      };

      this.ws.onclose = () => {
        console.warn('[SOC-WS] Connection lost. Reconnecting in', this.reconnectInterval / 1000, 's');
        this.ws = null;
        this.isConnecting = false;
        setTimeout(() => this.connect(), this.reconnectInterval);
      };

      this.ws.onerror = (err) => {
        console.error('[SOC-WS] Error encountered:', err);
        this.ws?.close();
      };
    } catch (e) {
      this.isConnecting = false;
      setTimeout(() => this.connect(), this.reconnectInterval);
    }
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

