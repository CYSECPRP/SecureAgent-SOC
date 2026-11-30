export interface ServiceHealth {
  status: string;
  latency_ms?: number;
  details?: string;
}

export interface ExecutionTimings {
  operation: string;
  total_ms: number;
  total_seconds: number;
  stages_ms: Record<string, number>;
  swarm_stages?: Array<{
    stage: string;
    duration_ms: number;
    sub_stages_ms?: Record<string, number>;
  }>;
}

export interface HealthCheckResponse {
  status: string;
  timestamp: string;
  version: string;
  environment: string;
  services: Record<string, ServiceHealth>;
  total_ms?: number;
}

export interface Alert {
  id: string;
  source: 'wazuh' | 'suricata' | 'email' | 'lanl';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'new' | 'triaged' | 'closed' | 'escalated';
  taint_score: number;
  source_ip?: string;
  destination_ip?: string;
  user_account?: string;
  hostname?: string;
  content_hash: string;
  incident_id?: string;
  created_at: string;
}

export interface EvidenceNode {
  node_id: string;
  type: string;
  source_field?: string;
  source_event_id?: string;
  statement: string;
  confidence: number;
  evidence_hash?: string;
  metadata?: Record<string, any>;
}

export interface AutonomyBreakdown {
  w_trust: number;
  w_entropy: number;
  w_criticality: number;
  raw_trust: number;
  raw_entropy: number;
  raw_criticality: number;
}

export interface AutonomyEvaluation {
  aei_score: number;
  tier: 'L1_LOW_RISK_AUTO' | 'L2_AUGMENTED_TRIAGE' | 'L4_MANDATORY_GATE' | string;
  action: 'AUTO_CLOSE' | 'ESCALATE_TO_ANALYST' | 'REQUIRE_EXPLICIT_APPROVAL' | string;
  rationale: string;
  requires_human_approval: boolean;
  breakdown: AutonomyBreakdown;
}

export interface ReactFlowNode {
  id: string;
  type: string;
  data: {
    label: string;
    subtext?: string;
    nodeType?: string;
    status?: string;
    color?: string;
    confidence?: number;
    taint?: number;
  };
  position: { x: number; y: number };
}

export interface ReactFlowEdge {
  id: string;
  source: string;
  target: string;
  animated?: boolean;
  label?: string;
  style?: Record<string, any>;
}

export interface XAIDAG {
  nodes: ReactFlowNode[];
  edges: ReactFlowEdge[];
  egs_score: number;
  is_grounded: boolean;
  verdict: string;
  critique_rounds: number;
}

export interface TriageResponse {
  alert_id: string;
  incident_id: string;
  assigned_specialist: string;
  specialist_hypothesis: string;
  critique_rounds: number;
  critique_history: Array<{
    round: number;
    agent: string;
    role: string;
    content: string;
  }>;
  egs_score: number;
  final_verdict: Record<string, any>;
  autonomy_evaluation: AutonomyEvaluation;
  xai_dag: XAIDAG;
  swarm_status?: 'RUNNING' | 'COMPLETED' | 'DEFERRED' | string;
  cache_hit?: boolean;
  swarm_timings?: ExecutionTimings;
  swarm_stages?: Array<{
    stage: string;
    duration_ms: number;
    sub_stages_ms?: Record<string, number>;
  }>;
  execution_timings?: ExecutionTimings;
}

export interface GeneratedRule {
  id: string;
  incident_id: string;
  rule_type: 'sigma' | 'suricata' | 'yara';
  rule_title: string;
  rule_content: string;
  syntax_valid: boolean;
  backtest_total_events: number;
  backtest_false_positives: number;
  backtest_fpr: number;
  status: 'PENDING_APPROVAL' | 'APPROVED_FOR_DEPLOYMENT' | 'DEPLOYED' | 'REJECTED';
  approved_by?: string;
  created_at: string;
  execution_timings?: ExecutionTimings;
}

export interface LedgerVerification {
  is_valid: boolean;
  total_entries_verified: number;
  genesis_valid: boolean;
  hash_linkage_valid: boolean;
  signatures_valid: boolean;
  tampered_indices: number[];
  failure_reason?: string;
  tip_hash?: string;
}

