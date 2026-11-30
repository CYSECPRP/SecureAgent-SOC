import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

/**
 * Demo mode: answers API calls from public/demo/snapshot.json, which holds real responses that
 * backend/scripts/export_demo_data.py recorded from the SecureAgent-SOC API for synthetic sample alerts.
 */
export type Snapshot = Record<string, any> & {
  meta?: {
    generated_at?: string;
    note?: string;
    llm_provider?: string;
    alerts?: number;
  };
  alerts: any[];
  triage: Record<string, any>;
};

let snapshotRequest: Promise<Snapshot> | null = null;

export function loadSnapshot(): Promise<Snapshot> {
  if (!snapshotRequest) {
    snapshotRequest = fetch(`${import.meta.env.BASE_URL}demo/snapshot.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`Demo data not found (HTTP ${response.status})`);
        return response.json() as Promise<Snapshot>;
      })
      .catch((error) => {
        snapshotRequest = null;
        throw error;
      });
  }
  return snapshotRequest;
}

const clone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

function parseBody(data: unknown): Record<string, any> {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return (data as Record<string, any>) || {};
}

class DemoNotFound extends Error {}

function route(
  snapshot: Snapshot,
  method: string,
  path: string,
  params: URLSearchParams,
  body: Record<string, any>,
): unknown {
  const int = (name: string, fallback: number) => {
    const value = Number(params.get(name));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };
  let match: RegExpMatchArray | null;

  if (method === 'get' && path === '/health') return snapshot.health;
  if (method === 'get' && path === '/alerts') {
    const source = params.get('source');
    const offset = Number(params.get('offset')) || 0;
    const alerts = snapshot.alerts.filter((alert) => !source || alert.source === source);
    return alerts.slice(offset, offset + int('limit', 50));
  }
  if (method === 'get' && path === '/alerts/count') return snapshot.alerts_count;
  if ((match = path.match(/^\/alerts\/([^/]+)\/triage$/))) {
    const result = snapshot.triage[decodeURIComponent(match[1])];
    if (!result) throw new DemoNotFound('This alert is not part of the recorded demo.');
    return { ...clone(result), cache_hit: method === 'get' };
  }
  if (method === 'get' && path === '/governance/trust') return snapshot.trust;
  if (method === 'get' && (match = path.match(/^\/governance\/xai-dag\/([^/]+)$/))) {
    const dag = snapshot.xai_dags?.[decodeURIComponent(match[1])];
    if (!dag) throw new DemoNotFound('No reasoning graph recorded for this incident.');
    return dag;
  }
  if (method === 'post' && path === '/governance/feedback') {
    return {
      ...clone(snapshot.feedback),
      incident_id: body.incident_id,
      verdict: body.verdict ?? snapshot.feedback?.verdict,
    };
  }
  if (method === 'post' && path === '/rules/generate') {
    const type = ['sigma', 'suricata', 'yara'].includes(body.rule_type) ? body.rule_type : 'sigma';
    const rule = clone(snapshot.rules.generate[type]);
    const recordedIncident: string = snapshot.rules.incident_id;
    if (body.incident_id && body.incident_id !== recordedIncident) {
      const swap = (text: unknown) =>
        typeof text === 'string' ? text.split(recordedIncident).join(body.incident_id) : text;
      rule.incident_id = body.incident_id;
      rule.rule_title = swap(rule.rule_title);
      rule.rule_content = swap(rule.rule_content);
    }
    return rule;
  }
  if (method === 'post' && path === '/rules/backtest') {
    const recorded = snapshot.rules.backtest[body.rule_id];
    if (recorded) return recorded;
    const sameType = Object.values(snapshot.rules.generate).find(
      (rule: any) => rule.rule_type === body.rule_type,
    ) as any;
    return {
      ...clone(snapshot.rules.backtest[sameType?.id]),
      id: body.rule_id,
      rule_content: body.rule_content,
    };
  }
  if (method === 'post' && path === '/rules/deploy') {
    const recorded = snapshot.rules.deploy[body.rule_id] ?? Object.values(snapshot.rules.deploy)[0];
    return {
      ...clone(recorded),
      rule_id: body.rule_id,
      target_engine: body.target_engine,
    };
  }
  if (method === 'get' && path === '/sse/topology') return snapshot.topology;
  if (method === 'post' && path === '/sse/validate-path') {
    const recorded = snapshot.paths[`${body.source}|${body.destination}`];
    if (!recorded)
      throw new DemoNotFound('This path is not part of the recorded demo. Connect a live backend to check any path.');
    return recorded;
  }
  if (method === 'get' && path === '/ledger/records') {
    const records = snapshot.ledger_records;
    const offset = Number(params.get('offset')) || 0;
    return {
      ...records,
      entries: records.entries.slice(offset, offset + int('limit', 50)),
    };
  }
  if (method === 'get' && path === '/ledger/verify') return snapshot.ledger_verify;
  if (method === 'get' && path === '/watchdog/status') {
    const status = snapshot.watchdog?.[params.get('agent_id') ?? ''];
    if (!status) throw new DemoNotFound('No watchdog status recorded for this agent.');
    return status;
  }
  if (method === 'get' && path === '/security-controls/status') return snapshot.security_controls;
  throw new DemoNotFound('Not available in the recorded demo. Connect a live backend.');
}

/** Axios adapter used in demo mode instead of the network. */
export async function demoAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const snapshot = await loadSnapshot();
  const url = new URL(config.url || '/', 'http://demo.invalid');
  const params = new URLSearchParams(url.search);
  Object.entries(config.params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) params.set(key, String(value));
  });
  const method = (config.method || 'get').toLowerCase();

  // A short pause so loading states behave as they do with a real backend.
  await new Promise((resolve) => setTimeout(resolve, 120));

  const respond = (status: number, data: unknown): AxiosResponse => ({
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Not Found',
    headers: new AxiosHeaders({
      'content-type': 'application/json',
      'x-demo-data': 'true',
    }),
    config,
    request: null,
  });

  try {
    return respond(200, clone(route(snapshot, method, url.pathname, params, parseBody(config.data))));
  } catch (error) {
    if (!(error instanceof DemoNotFound)) throw error;
    const response = respond(404, { detail: error.message });
    throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config, null, response);
  }
}
