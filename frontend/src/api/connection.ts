import { useSyncExternalStore } from 'react';

export type Mode = 'live' | 'demo';

export interface ConnectionSettings {
  /** "demo" replays recorded API answers; "live" calls the backend at apiBase. */
  mode: Mode;
  /** API base, for example "/api/v1" (same server) or "https://example-8000.app.github.dev/api/v1". */
  apiBase: string;
  /** Optional X-API-Key. Kept for this browser session only. */
  apiKey: string;
}

export const DEFAULT_API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const DEFAULT_MODE: Mode = import.meta.env.VITE_DEFAULT_MODE === 'demo' ? 'demo' : 'live';

const SETTINGS_KEY = 'secureagent.connection';
const API_KEY_KEY = 'secureagent.apiKey';

function load(): ConnectionSettings {
  const settings: ConnectionSettings = {
    mode: DEFAULT_MODE,
    apiBase: DEFAULT_API_BASE,
    apiKey: '',
  };
  try {
    const saved = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || '{}');
    if (saved.mode === 'live' || saved.mode === 'demo') settings.mode = saved.mode;
    if (typeof saved.apiBase === 'string' && saved.apiBase) settings.apiBase = saved.apiBase;
    settings.apiKey = window.sessionStorage.getItem(API_KEY_KEY) || '';
  } catch {
    // Storage can be blocked (private mode); the defaults still work.
  }
  return settings;
}

let current = load();
const listeners = new Set<() => void>();

export function getConnection(): ConnectionSettings {
  return current;
}

export function setConnection(next: Partial<ConnectionSettings>): void {
  current = { ...current, ...next };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ mode: current.mode, apiBase: current.apiBase }));
    if (current.apiKey) window.sessionStorage.setItem(API_KEY_KEY, current.apiKey);
    else window.sessionStorage.removeItem(API_KEY_KEY);
  } catch {
    // Not fatal: the settings still apply until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeConnection(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useConnection(): ConnectionSettings {
  return useSyncExternalStore(subscribeConnection, getConnection, getConnection);
}

/**
 * Turns what a person pastes into an API base:
 * "abc-8000.app.github.dev" -> "https://abc-8000.app.github.dev/api/v1".
 */
export function normalizeApiBase(input: string): string {
  let value = input.trim().replace(/\/+$/, '');
  if (!value) return DEFAULT_API_BASE;
  if (!/^https?:\/\//i.test(value) && !value.startsWith('/')) {
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(value);
    value = `${local ? 'http' : 'https'}://${value}`;
  }
  if (/^https?:\/\//i.test(value) && !/\/api\/v\d+$/i.test(value)) {
    value = `${value.replace(/\/docs$/i, '')}/api/v1`;
  }
  return value;
}

/** Where the backend lives, for labels: "this server" or the host name. */
export function describeBackend(settings: ConnectionSettings): string {
  if (settings.apiBase.startsWith('/')) return 'this server';
  try {
    return new URL(settings.apiBase).host;
  } catch {
    return settings.apiBase;
  }
}

/** WebSocket address of the live event feed for the configured backend. */
export function feedUrl(settings: ConnectionSettings): string {
  const configured = import.meta.env.VITE_WS_URL;
  const base = settings.apiBase.startsWith('/') ? `${window.location.origin}${settings.apiBase}` : settings.apiBase;
  const url =
    configured && settings.apiBase === DEFAULT_API_BASE
      ? new URL(configured, window.location.href)
      : new URL(`${base}/ws/soc-feed`);
  if (url.protocol === 'https:') url.protocol = 'wss:';
  if (url.protocol === 'http:') url.protocol = 'ws:';
  if (settings.apiKey) url.searchParams.set('api_key', settings.apiKey);
  return url.toString();
}
