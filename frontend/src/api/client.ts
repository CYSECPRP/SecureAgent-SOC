import axios from 'axios';
import {
  HealthCheckResponse,
  Alert,
  TriageResponse,
  GeneratedRule,
  LedgerVerification,
} from './types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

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

