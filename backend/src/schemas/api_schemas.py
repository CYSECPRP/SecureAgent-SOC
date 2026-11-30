from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict

from src.schemas.enums import (
    AlertSeverity,
    AlertStatus,
    TelemetrySource,
    IncidentStatus,
    AutonomyLevel,
    AgentRole,
    VerdictDecision,
)


# ==============================================================================
# Health Check Schemas
# ==============================================================================
class ServiceHealth(BaseModel):
    status: str
    latency_ms: Optional[float] = None
    details: Optional[str] = None


class HealthCheckResponse(BaseModel):
    status: str
    timestamp: datetime
    version: str
    environment: str
    services: Dict[str, ServiceHealth]
    total_ms: Optional[float] = None


# ==============================================================================
# Alert Schemas
# ==============================================================================
class AlertCreate(BaseModel):
    source: TelemetrySource
    raw_payload: Dict[str, Any]
    normalized_data: Optional[Dict[str, Any]] = None
    severity: Optional[AlertSeverity] = AlertSeverity.MEDIUM
    source_ip: Optional[str] = None
    destination_ip: Optional[str] = None
    user_account: Optional[str] = None
    hostname: Optional[str] = None


class AlertIngestResponse(BaseModel):
    id: str
    status: str
    taint_score: float
    is_injection_detected: bool
    is_duplicate: bool
    content_hash: str
    queue_name: Optional[str] = None
    execution_timings: Optional[Dict[str, Any]] = None


class AlertRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    source: TelemetrySource
    severity: AlertSeverity
    status: AlertStatus
    taint_score: float
    source_ip: Optional[str] = None
    destination_ip: Optional[str] = None
    user_account: Optional[str] = None
    hostname: Optional[str] = None
    content_hash: str
    incident_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AlertIngestBatch(BaseModel):
    alerts: List[AlertCreate]


# ==============================================================================
# Evidence DAG Schemas
# ==============================================================================
class EvidenceNodeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    incident_id: str
    node_type: str
    title: str
    details: Dict[str, Any]
    source_ref: Optional[str] = None
    is_verified: bool
    taint_score: float
    created_at: datetime


class EvidenceDAGRead(BaseModel):
    incident_id: str
    nodes: List[EvidenceNodeRead]
    evidence_grounding_score: float
    is_grounded: bool


# ==============================================================================
# N4: Signed Evidence Ledger Schemas
# ==============================================================================
class LedgerEntryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    sequence_num: int
    incident_id: str
    agent_role: AgentRole
    action_type: str
    action_payload: Dict[str, Any]
    previous_hash: str
    entry_hash: str
    signature: str
    key_id: str
    created_at: datetime


class LedgerAuditResult(BaseModel):
    incident_id: str
    total_entries: int
    is_chain_valid: bool
    is_signature_valid: bool
    verified_at: datetime
    broken_sequence_num: Optional[int] = None


# ==============================================================================
# Incident Schemas
# ==============================================================================
class IncidentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: Optional[str] = None
    status: IncidentStatus
    verdict: Optional[VerdictDecision] = None
    confidence: float
    entropy_score: float
    asset_criticality: float
    agent_trust_score: float
    aei_score: float
    autonomy_level: AutonomyLevel
    critique_rounds: int
    path_validated: bool
    evidence_grounding_score: float
    ledger_tamper_verified: bool
    analyst_override: bool
    analyst_verdict: Optional[str] = None
    analyst_feedback: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    alerts: List[AlertRead] = []


class AnalystFeedbackCreate(BaseModel):
    verdict: VerdictDecision
    feedback: Optional[str] = None
    approved_action: Optional[str] = None
    analyst_name: str = "SOC Lead Analyst"


# ==============================================================================
# Governance & Trust Schemas
# ==============================================================================
class AgentTrustRead(BaseModel):
    agent_role: AgentRole
    trust_score: float
    total_invocations: int
    successful_triages: int
    analyst_overrides: int
    avg_entropy: float
    is_frozen: bool


# ==============================================================================
# N5: Generated Rule Schemas
# ==============================================================================
class GeneratedRuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    incident_id: Optional[str] = None
    rule_type: str
    rule_title: str
    rule_content: str
    syntax_valid: bool
    backtest_total_events: int
    backtest_false_positives: int
    backtest_fpr: float
    status: str
    approved_by: Optional[str] = None
    created_at: datetime


class RuleDeployRequest(BaseModel):
    rule_id: str
    target_engine: str  # wazuh | suricata
    analyst_name: str


# ==============================================================================
# N1: SSE Path Validation Schemas
# ==============================================================================
class PathValidationRequest(BaseModel):
    source: str
    destination: str
    protocol: Optional[str] = None
    port: Optional[int] = None
    user_role: Optional[str] = None


class PathValidationResponse(BaseModel):
    is_valid: bool
    status: str
    reason: str
    source_ip: str
    destination_ip: str
    source_host: Optional[str] = None
    destination_host: Optional[str] = None
    source_criticality: float = 0.0
    destination_criticality: float = 0.0
    shortest_path_hops: List[str] = []
    violation_code: Optional[str] = None
    execution_ms: Optional[float] = None


# ==============================================================================
# N3: Watchdog Schemas
# ==============================================================================
class WatchdogStatusResponse(BaseModel):
    agent_id: str
    state: str
    total_invocations: int
    window_invocations: int
    is_safe: bool
    violation_reason: Optional[str] = None
    execution_ms: Optional[float] = None


class WatchdogResetRequest(BaseModel):
    agent_id: str
    admin_user: str = "soc_admin"
    reason: str = "Analyst review cleared"


# ==============================================================================
# N4: Ledger Append Schema
# ==============================================================================
class LedgerRecordRequest(BaseModel):
    incident_id: str
    agent_id: str
    action: str
    evidence_payload: Dict[str, Any]


# ==============================================================================
# Stage 4: Governance & AEI Schemas
# ==============================================================================
class AEIEvaluateRequest(BaseModel):
    agent_role: AgentRole = AgentRole.TRIAGE_AGENT
    confidence: float = Field(0.85, ge=0.0, le=1.0)
    entropy: float = Field(0.15, ge=0.0, le=1.0)
    asset_criticality: float = Field(0.50, ge=0.0, le=1.0)
    is_critical_action: bool = False


class AEIEvaluateResponse(BaseModel):
    aei_score: float
    autonomy_level: AutonomyLevel
    action_recommendation: str
    explanation: str


class AnalystFeedbackSubmission(BaseModel):
    incident_id: str
    agent_role: AgentRole
    verdict: VerdictDecision
    is_override: bool
    analyst_name: str = "SOC Lead Analyst"
    feedback_notes: Optional[str] = None
    corrected_action: Optional[str] = None
    raw_alert_input: Optional[Dict[str, Any]] = None
    agent_faulty_hypothesis: Optional[str] = None


# ==============================================================================
# Stage 4: Rule Generation & Back-Testing Schemas
# ==============================================================================
class RuleGenerateRequest(BaseModel):
    incident_id: str
    title: str
    iocs: Dict[str, Any] = Field(default_factory=dict)
    mitre_attack: List[str] = Field(default_factory=list)


class RuleGenerateResponse(BaseModel):
    incident_id: str
    title: str
    sigma_rule: str
    suricata_rule: str
    yara_rule: str
    syntax_valid: bool


class RuleBacktestRequest(BaseModel):
    rule_type: str  # sigma | suricata | yara
    rule_content: str
    sample_limit: int = 1000


class RuleBacktestResponse(BaseModel):
    rule_type: str
    total_events_replayed: int
    false_positives: int
    empirical_fpr: float
    passed_threshold: bool
    status: str
    sample_conflicts: List[Dict[str, Any]] = Field(default_factory=list)


# ==============================================================================
# SC3: Memory Poisoning Guard Schemas
# ==============================================================================
class MemoryWriteValidationRequest(BaseModel):
    incident_id: str
    agent_role: str = "triage_agent"
    verdict: str
    taint_score: float = Field(0.0, ge=0.0, le=1.0)
    egs_score: float = Field(1.0, ge=0.0, le=1.0)
    reasoning: str = ""
    evidence_nodes: Optional[List[Dict[str, Any]]] = None
    indicator_keys: Optional[List[str]] = None
    human_approved: bool = False
    target_store: str = "incident_memory"


class MemoryWriteValidationResponse(BaseModel):
    allowed: bool
    status: str
    target_store: str
    incident_id: str
    taint_score: float
    egs_score: float
    violation_code: Optional[str] = None
    reason: str
    checks_passed: List[str] = Field(default_factory=list)
    checks_failed: List[str] = Field(default_factory=list)
    timestamp: str
    execution_ms: Optional[float] = None


