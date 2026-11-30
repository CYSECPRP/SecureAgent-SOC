import axios from 'axios';
import {
  HealthCheckResponse,
  Alert,
  TriageResponse,
  GeneratedRule,
  LedgerVerification,
} from './types';
import { ConnectionSettings, getConnection } from './connection';
import { demoAdapter } from './demo';

const api = axios.create({
  headers: {
    'Content-Type': 'application/json',
  },
});

// Every request follows the current connection settings: live backend (with optional API key) or recorded demo data.
api.interceptors.request.use((config) => {
  const connection = getConnection();
  config.baseURL = connection.apiBase;
  if (connection.apiKey) config.headers.set('X-API-Key', connection.apiKey);
  if (connection.mode === 'demo') config.adapter = demoAdapter;
  return config;
});

export interface ConnectionCheck {
  ok: boolean;
  message: string;
  health?: HealthCheckResponse;
}

/** Checks a backend before switching to it: reachable, really SecureAgent-SOC, and the API key accepted. */
export const checkConnection = async (settings: ConnectionSettings): Promise<ConnectionCheck> => {
  const headers = settings.apiKey ? { 'X-API-Key': settings.apiKey } : undefined;
  try {
    const health = await axios.get<HealthCheckResponse>(`${settings.apiBase}/health`, { timeout: 8000, headers });
    if (!health.data || typeof health.data !== 'object' || !('services' in health.data)) {
      return {
        ok: false,
        message: 'That address answered, but not like the SecureAgent-SOC API. Check the URL (it should end with /api/v1).',
      };
    }
    try {
      await axios.get(`${settings.apiBase}/alerts/count`, { timeout: 8000, headers });
    } catch (error: any) {
      if (error?.response?.status === 401) {
        return { ok: false, message: 'The backend needs an API key, or the key is wrong.', health: health.data };
      }
      throw error;
    }
    return { ok: true, message: `Connected: backend ${health.data.version}, status ${health.data.status}.`, health: health.data };
  } catch (error: any) {
    if (error?.response) {
      return { ok: false, message: `The backend answered with HTTP ${error.response.status}.` };
    }
    return {
      ok: false,
      message:
        'Could not reach the backend. Is it running, is the port public (Codespaces: Ports tab > Port Visibility > Public), and does it allow this website (ALLOWED_ORIGINS)?',
    };
  }
};

export const getHealth = async (): Promise<HealthCheckResponse> => {
  const res = await api.get('/health');
  return res.data;
};

export const getAlerts = async (limit: number = 50, offset: number = 0, source?: string): Promise<Alert[]> => {
  const params: Record<string, any> = { limit, offset };
  if (source) params.source = source;
  const res = await api.get('/alerts', { params });
  return res.data;
};

export const getAlertsCount = async (): Promise<number> => {
  const res = await api.get('/alerts/count');
  return res.data.total_alerts || 0;
};

export const triageAlert = async (alertId: string, refresh: boolean = false): Promise<TriageResponse> => {
  const res = await api.post(`/alerts/${alertId}/triage`, null, {
    params: refresh ? { refresh: true } : undefined,
  });
  return res.data;
};

export const getCachedTriage = async (alertId: string): Promise<TriageResponse> => {
  const res = await api.get(`/alerts/${alertId}/triage`);
  return res.data;
};

export const submitAnalystFeedback = async (
  incidentId: string,
  verdict: 'CONFIRM' | 'OVERRIDE',
  approvedAction?: string,
  feedback?: string
) => {
  const res = await api.post('/governance/feedback', {
    incident_id: incidentId,
    verdict,
    approved_action: approvedAction,
    feedback: feedback || 'Analyst validation submitted from blue-team console.',
    analyst_name: 'Lead SOC Analyst',
  });
  return res.data;
};

export const getTrustScores = async () => {
  const res = await api.get('/governance/trust');
  return res.data;
};

export const getXAIDAG = async (incidentId: string) => {
  const res = await api.get(`/governance/xai-dag/${incidentId}`);
  return res.data;
};

export const generateRule = async (incidentId: string, iocs: Record<string, any>, ruleType: 'sigma' | 'suricata' | 'yara' = 'sigma') => {
  const res = await api.post('/rules/generate', {
    incident_id: incidentId,
    iocs,
    rule_type: ruleType,
  });
  return res.data;
};

export const backtestRule = async (ruleId: string, ruleContent: string, ruleType: string) => {
  const res = await api.post('/rules/backtest', {
    rule_id: ruleId,
    rule_content: ruleContent,
    rule_type: ruleType,
  });
  return res.data;
};

export const deployRule = async (ruleId: string, targetEngine: string) => {
  const res = await api.post('/rules/deploy', {
    rule_id: ruleId,
    target_engine: targetEngine,
    analyst_name: 'Lead SOC Analyst',
  });
  return res.data;
};

export const getCMDBTopology = async () => {
  const res = await api.get('/sse/topology');
  return res.data;
};

export const validateSSEPath = async (source: string, destination: string, protocol?: string, port?: number) => {
  const res = await api.post('/sse/validate-path', {
    source,
    destination,
    protocol,
    port,
  });
  return res.data;
};

export const getLedgerRecords = async (limit: number = 20) => {
  const res = await api.get(`/ledger/records?limit=${limit}`);
  return res.data;
};

export const verifyLedger = async (): Promise<LedgerVerification> => {
  const res = await api.get('/ledger/verify');
  return res.data;
};

