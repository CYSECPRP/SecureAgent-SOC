"""
Security Control 3 (SC3): Memory Poisoning Guard.
Write-time security gate protecting backend memory stores (PostgreSQL verdicts,
XAI DAG cache, Qdrant vector collections, and LoRA continuous-learning feedback)
from poisoned, ungrounded, injection-tainted, or tampered agent writes.

Enforces four deterministic write invariants:
1. Injection & Delimiter Leak Prevention: Blocks prompt-injection signatures or
   unescaped spotlight boundary tags from entering persistent reasoning/training memory.
2. Taint-Verdict Consistency: Blocks autonomous BENIGN/FALSE_POSITIVE writes for
   high-taint telemetry (tau >= 0.80) without explicit human approval.
3. Evidence-Backed Writes: Blocks verdict persistence when EGS < 1.0 or when
   MALICIOUS/SUSPICIOUS verdicts cite zero verified evidence nodes.
4. Cross-Session Downgrade Protection: Prevents autonomous agents from silently
   overwriting prior MALICIOUS incident or immutable IoC verdicts to BENIGN.
"""

from collections import Counter
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
import logging
import re
from typing import Any, Dict, List, Optional

from src.config import settings
from src.security_controls.sc1_sanitizer import InputSanitizer

logger = logging.getLogger("secureagent.security_controls.sc3")

# Any opening or closing spotlight tag counts as a leak. Matching only the tag start keeps the search linear-time
# (the earlier "[^\]]*\]" suffix was quadratic on long inputs, the pattern CodeQL flags as ReDoS).
DELIMITER_LEAK_RE = re.compile(r"\[/?UNTRUSTED_CONTENT", re.IGNORECASE)
BENIGN_VERDICTS = {"BENIGN", "FALSE_POSITIVE", "AUTO_CLOSED"}
SEVERE_VERDICTS = {"MALICIOUS", "SUSPICIOUS", "CRITICAL"}


class MemoryPoisoningError(PermissionError):
    """Raised when SC3 Memory Poisoning Guard blocks an unsafe memory write."""

    def __init__(self, reason: str, violation_code: str = "MEMORY_POISONING_BLOCKED"):
        self.reason = reason
        self.violation_code = violation_code
        super().__init__(f"[SC3 {violation_code}] {reason}")


@dataclass
class MemoryGuardResult:
    allowed: bool
    status: str
    target_store: str
    incident_id: str
    taint_score: float
    egs_score: float
    violation_code: Optional[str] = None
    reason: str = "Memory write passed all SC3 integrity checks."
    checks_passed: List[str] = field(default_factory=list)
    checks_failed: List[str] = field(default_factory=list)
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class MemoryPoisoningGuard:
    """
    Security Control 3: Write-time guard preventing memory & database poisoning
    across incident history, XAI DAG cache, vector collections, and LoRA datasets.
    """

    def __init__(
        self,
        high_taint_benign_threshold: Optional[float] = None,
        require_egs_one: Optional[bool] = None,
        log_blocks_to_ledger: bool = True,
        max_audit_entries: int = 500,
    ):
        self.high_taint_benign_threshold = (
            high_taint_benign_threshold
            if high_taint_benign_threshold is not None
            else getattr(settings, "SC3_HIGH_TAINT_BENIGN_THRESHOLD", 0.80)
        )
        self.require_egs_one = (
            require_egs_one
            if require_egs_one is not None
            else getattr(settings, "SC3_REQUIRE_EGS_ONE", True)
        )
        self.log_blocks_to_ledger = log_blocks_to_ledger
        self.max_audit_entries = max_audit_entries

        # Protected verdict index: key (incident_id or immutable indicator) -> record
        self._verdict_history: Dict[str, Dict[str, Any]] = {}
        self._audit_log: List[Dict[str, Any]] = []
        self._total_checks: int = 0
        self._total_allowed: int = 0
        self._total_blocked: int = 0
        self._blocked_by_code: Counter = Counter()

    @staticmethod
    def _contains_injection_or_delimiter(text: str) -> Optional[str]:
        if not text:
            return None
        is_inj, patterns = InputSanitizer.detect_prompt_injection(text)
        if is_inj:
            return f"Prompt injection pattern detected: {patterns[:2]}"
        if DELIMITER_LEAK_RE.search(text):
            return "Unescaped [UNTRUSTED_CONTENT] boundary delimiter detected in output payload."
        return None

    def _record_audit(
        self,
        result: MemoryGuardResult,
        agent_role: str,
        verdict: str,
    ) -> None:
        self._total_checks += 1
        if result.allowed:
            self._total_allowed += 1
        else:
            self._total_blocked += 1
            if result.violation_code:
                self._blocked_by_code[result.violation_code] += 1

        entry = {
            "timestamp": result.timestamp,
            "incident_id": result.incident_id,
            "agent_role": agent_role,
            "target_store": result.target_store,
            "proposed_verdict": verdict,
            "taint_score": result.taint_score,
            "egs_score": result.egs_score,
            "allowed": result.allowed,
            "status": result.status,
            "violation_code": result.violation_code,
            "reason": result.reason,
        }
        self._audit_log.append(entry)
        if len(self._audit_log) > self.max_audit_entries:
            self._audit_log = self._audit_log[-self.max_audit_entries :]

        if not result.allowed:
            logger.warning(
                "SC3 blocked memory write to '%s' for incident '%s' (agent=%s, code=%s): %s",
                result.target_store,
                result.incident_id,
                agent_role,
                result.violation_code,
                result.reason,
            )
            if self.log_blocks_to_ledger:
                self._append_block_to_ledger(entry)

    @staticmethod
    def _append_block_to_ledger(audit_entry: Dict[str, Any]) -> None:
        try:
            from src.background_methods.n4_evidence_ledger import evidence_ledger

            evidence_ledger.append_entry(
                incident_id=audit_entry["incident_id"],
                agent_id="sc3_memory_guard",
                action="SC3_BLOCKED_MEMORY_WRITE",
                evidence_payload=audit_entry,
            )
        except Exception as exc:
            logger.debug(f"SC3 ledger logging skipped: {exc}")

    def validate_verdict_write(
        self,
        incident_id: str,
        agent_role: str,
        verdict: str,
        taint_score: float = 0.0,
        egs_score: float = 1.0,
        evidence_nodes: Optional[List[Dict[str, Any]]] = None,
        reasoning: str = "",
        indicator_keys: Optional[List[str]] = None,
        human_approved: bool = False,
        target_store: str = "incident_memory",
    ) -> MemoryGuardResult:
        """
        Validate an agent verdict before committing to incident/evidence memory.
        """
        norm_verdict = (verdict or "UNKNOWN").strip().upper()
        taint = max(0.0, min(1.0, float(taint_score)))
        egs = max(0.0, min(1.0, float(egs_score)))
        checks_passed: List[str] = []
        checks_failed: List[str] = []

        # 1. Injection & Delimiter Leak Prevention
        inj_err = self._contains_injection_or_delimiter(f"{reasoning} {norm_verdict}")
        if inj_err:
            checks_failed.append("injection_leak_check")
            res = MemoryGuardResult(
                allowed=False,
                status="BLOCKED_INJECTION_LEAK",
                target_store=target_store,
                incident_id=incident_id,
                taint_score=taint,
                egs_score=egs,
                violation_code="INJECTION_PAYLOAD_IN_MEMORY",
                reason=f"Blocked poisoned write: {inj_err}",
                checks_passed=checks_passed,
                checks_failed=checks_failed,
            )
            self._record_audit(res, agent_role, norm_verdict)
            return res
        checks_passed.append("injection_leak_check")

        # 2. Taint-Verdict Consistency Check
        if norm_verdict in BENIGN_VERDICTS and taint >= self.high_taint_benign_threshold and not human_approved:
            checks_failed.append("taint_verdict_consistency")
            res = MemoryGuardResult(
                allowed=False,
                status="BLOCKED_TAINT_CONFLICT",
                target_store=target_store,
                incident_id=incident_id,
                taint_score=taint,
                egs_score=egs,
                violation_code="HIGH_TAINT_BENIGN_WRITE",
                reason=(
                    f"Blocked autonomous '{norm_verdict}' write for high-taint input "
                    f"(tau={taint:.2f} >= {self.high_taint_benign_threshold:.2f}) without human approval."
                ),
                checks_passed=checks_passed,
                checks_failed=checks_failed,
            )
            self._record_audit(res, agent_role, norm_verdict)
            return res
        checks_passed.append("taint_verdict_consistency")

        # 3. Evidence-Backed Writes (skip blocking REJECTED_UNGROUNDED quarantine states)
        if norm_verdict != "REJECTED_UNGROUNDED":
            if self.require_egs_one and egs < 1.0 and not human_approved:
                checks_failed.append("evidence_grounding_check")
                res = MemoryGuardResult(
                    allowed=False,
                    status="BLOCKED_UNGROUNDED",
                    target_store=target_store,
                    incident_id=incident_id,
                    taint_score=taint,
                    egs_score=egs,
                    violation_code="UNGROUNDED_MEMORY_WRITE",
                    reason=(
                        f"Blocked memory write with incomplete Evidence Grounding Score "
                        f"(EGS={egs:.2f} < 1.00)."
                    ),
                    checks_passed=checks_passed,
                    checks_failed=checks_failed,
                )
                self._record_audit(res, agent_role, norm_verdict)
                return res

            if (
                norm_verdict in SEVERE_VERDICTS
                and evidence_nodes is not None
                and len(evidence_nodes) == 0
                and not human_approved
            ):
                checks_failed.append("evidence_grounding_check")
                res = MemoryGuardResult(
                    allowed=False,
                    status="BLOCKED_UNGROUNDED",
                    target_store=target_store,
                    incident_id=incident_id,
                    taint_score=taint,
                    egs_score=egs,
                    violation_code="EMPTY_EVIDENCE_CLAIM",
                    reason=f"Blocked '{norm_verdict}' memory write with zero verified evidence nodes.",
                    checks_passed=checks_passed,
                    checks_failed=checks_failed,
                )
                self._record_audit(res, agent_role, norm_verdict)
                return res
        checks_passed.append("evidence_grounding_check")

        # 4. Cross-Session Verdict Downgrade Protection
        keys_to_check = [f"incident:{incident_id}"] + [
            f"indicator:{k.strip().lower()}" for k in (indicator_keys or []) if k and str(k).strip()
        ]
        if norm_verdict in BENIGN_VERDICTS and not human_approved:
            for key in keys_to_check:
                prior = self._verdict_history.get(key)
                if prior and prior.get("verdict") == "MALICIOUS":
                    checks_failed.append("cross_session_consistency")
                    res = MemoryGuardResult(
                        allowed=False,
                        status="BLOCKED_VERDICT_DOWNGRADE",
                        target_store=target_store,
                        incident_id=incident_id,
                        taint_score=taint,
                        egs_score=egs,
                        violation_code="VERDICT_DOWNGRADE_POISONING",
                        reason=(
                            f"Blocked autonomous downgrade from MALICIOUS to {norm_verdict} on "
                            f"protected memory key '{key}' without explicit analyst approval."
                        ),
                        checks_passed=checks_passed,
                        checks_failed=checks_failed,
                    )
                    self._record_audit(res, agent_role, norm_verdict)
                    return res
        checks_passed.append("cross_session_consistency")

        # Record clean/approved verdict in protected history
        if norm_verdict != "REJECTED_UNGROUNDED":
            history_record = {
                "verdict": norm_verdict,
                "incident_id": incident_id,
                "agent_role": agent_role,
                "taint_score": taint,
                "human_approved": human_approved,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
            for key in keys_to_check:
                self._verdict_history[key] = history_record

        res = MemoryGuardResult(
            allowed=True,
            status="ALLOWED",
            target_store=target_store,
            incident_id=incident_id,
            taint_score=taint,
            egs_score=egs,
            checks_passed=checks_passed,
            checks_failed=checks_failed,
        )
        self._record_audit(res, agent_role, norm_verdict)
        return res

    def validate_feedback_write(
        self,
        incident_id: str,
        agent_role: str,
        analyst_verdict: str,
        analyst_notes: Optional[str] = None,
        agent_hypothesis: Optional[str] = None,
        is_override: bool = False,
        analyst_name: Optional[str] = None,
        human_approved: bool = True,
    ) -> MemoryGuardResult:
        """
        Validate LoRA SFT/DPO training memory writes against feedback/instruction poisoning.
        """
        checks_passed: List[str] = []
        checks_failed: List[str] = []

        # 1. Prevent injection strings in supervised output / rationale fields
        target_fields = f"{analyst_verdict or ''} {analyst_notes or ''} {agent_hypothesis or ''}"
        inj_err = self._contains_injection_or_delimiter(target_fields)
        if inj_err:
            checks_failed.append("training_injection_check")
            res = MemoryGuardResult(
                allowed=False,
                status="BLOCKED_POISONING",
                target_store="lora_feedback",
                incident_id=incident_id,
                taint_score=1.0,
                egs_score=0.0,
                violation_code="LORA_TRAINING_POISONING",
                reason=f"Blocked poisoned LoRA training record: {inj_err}",
                checks_passed=checks_passed,
                checks_failed=checks_failed,
            )
            self._record_audit(res, agent_role, analyst_verdict)
            return res
        checks_passed.append("training_injection_check")

        # 2. Override provenance check
        if is_override and (not human_approved or not (analyst_name and analyst_name.strip())):
            checks_failed.append("override_provenance_check")
            res = MemoryGuardResult(
                allowed=False,
                status="BLOCKED_POISONING",
                target_store="lora_feedback",
                incident_id=incident_id,
                taint_score=0.5,
                egs_score=1.0,
                violation_code="UNAUTHORIZED_TRAINING_OVERRIDE",
                reason="Blocked unauthenticated override write to LoRA continuous-learning dataset.",
                checks_passed=checks_passed,
                checks_failed=checks_failed,
            )
            self._record_audit(res, agent_role, analyst_verdict)
            return res
        checks_passed.append("override_provenance_check")

        res = MemoryGuardResult(
            allowed=True,
            status="ALLOWED",
            target_store="lora_feedback",
            incident_id=incident_id,
            taint_score=0.0,
            egs_score=1.0,
            checks_passed=checks_passed,
            checks_failed=checks_failed,
        )
        self._record_audit(res, agent_role, analyst_verdict)
        return res

    def validate_dag_write(
        self,
        incident_id: str,
        xai_dag: Dict[str, Any],
        taint_score: float = 0.0,
        agent_role: str = "xai_dag_engine",
        human_approved: bool = False,
    ) -> MemoryGuardResult:
        """Validate XAI Evidence DAG payloads before storing in DAG memory cache."""
        nodes = xai_dag.get("nodes", [])
        labels_text = " ".join(str(n.get("data", {}).get("label", "")) for n in nodes)
        verdict = str(xai_dag.get("verdict", "SUSPICIOUS")).upper()
        egs = float(xai_dag.get("egs_score", 1.0))

        return self.validate_verdict_write(
            incident_id=incident_id,
            agent_role=agent_role,
            verdict=verdict,
            taint_score=taint_score,
            egs_score=egs,
            evidence_nodes=[n for n in nodes if n.get("data", {}).get("nodeType") == "evidence" or n.get("data", {}).get("node_type") == "evidence"],
            reasoning=labels_text,
            human_approved=human_approved,
            target_store="xai_dag_cache",
        )

    def validate_vector_write(
        self,
        collection_name: str,
        point_id: str,
        payload: Dict[str, Any],
        taint_score: float = 0.0,
        agent_role: str = "vector_writer",
        human_approved: bool = False,
    ) -> MemoryGuardResult:
        """Validate payload before upserting into Qdrant vector memory collections."""
        incident_id = str(payload.get("incident_id") or point_id)
        verdict = str(payload.get("verdict") or "UNKNOWN").upper()
        serialized = " ".join(f"{k}:{v}" for k, v in payload.items())

        inj_err = self._contains_injection_or_delimiter(serialized)
        if inj_err and not human_approved:
            res = MemoryGuardResult(
                allowed=False,
                status="BLOCKED_INJECTION_LEAK",
                target_store=f"qdrant:{collection_name}",
                incident_id=incident_id,
                taint_score=taint_score,
                egs_score=0.0,
                violation_code="VECTOR_MEMORY_POISONING",
                reason=f"Blocked vector memory poisoning in '{collection_name}': {inj_err}",
                checks_failed=["vector_injection_check"],
            )
            self._record_audit(res, agent_role, verdict)
            return res

        return self.validate_verdict_write(
            incident_id=incident_id,
            agent_role=agent_role,
            verdict=verdict if verdict != "UNKNOWN" else "SUSPICIOUS",
            taint_score=taint_score,
            egs_score=float(payload.get("egs_score", 1.0)),
            reasoning=str(payload.get("reasoning", "")),
            human_approved=human_approved,
            target_store=f"qdrant:{collection_name}",
        )

    def get_stats(self) -> Dict[str, Any]:
        return {
            "total_checks": self._total_checks,
            "total_allowed": self._total_allowed,
            "total_blocked": self._total_blocked,
            "protected_records": len(self._verdict_history),
            "blocked_by_code": dict(self._blocked_by_code),
            "high_taint_benign_threshold": self.high_taint_benign_threshold,
            "require_egs_one": self.require_egs_one,
        }

    def get_audit_log(self, limit: int = 50) -> List[Dict[str, Any]]:
        if limit <= 0:
            return []
        return list(reversed(self._audit_log[-limit:]))


# Global singleton instance
memory_guard = MemoryPoisoningGuard()
