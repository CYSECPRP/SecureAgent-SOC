"""
backend/src/governance/lora_collector.py
Continuous Learning & LoRA Feedback Collector.
Logs human-in-the-loop analyst feedback and verdict overrides into SFT & DPO instruction pairs.
Exports to data/lora_feedback.jsonl.
"""

from datetime import datetime, timezone
import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional

from src.config import settings
from src.security_controls.sc3_memory_guard import MemoryPoisoningError, memory_guard

logger = logging.getLogger("secureagent.governance.lora")


class LoRACollector:
    """
    Captures analyst corrections and overrides to continually build
    a gold-standard cybersecurity triage alignment dataset.
    """

    def __init__(self, output_path: Optional[str] = None):
        self.output_path = (
            Path(output_path)
            if output_path
            else settings.resolve_project_path(
                settings.LORA_FEEDBACK_PATH,
                "data/lora_feedback.jsonl",
            )
        )
        self.output_path.parent.mkdir(parents=True, exist_ok=True)

    def record_feedback(
        self,
        incident_id: str,
        agent_role: str,
        raw_alert_input: Any,
        agent_hypothesis: str,
        analyst_verdict: str,
        analyst_notes: Optional[str] = None,
        is_override: bool = False,
        confidence: float = 1.0,
        analyst_name: str = "Lead SOC Analyst",
        human_approved: bool = True,
    ) -> Dict[str, Any]:
        """
        Record analyst review pair after SC3 Memory Poisoning Guard validation.
        Exports dual-format record (Alpaca SFT + DPO pair).
        """
        guard_res = memory_guard.validate_feedback_write(
            incident_id=incident_id,
            agent_role=agent_role,
            analyst_verdict=analyst_verdict,
            analyst_notes=analyst_notes,
            agent_hypothesis=agent_hypothesis,
            is_override=is_override,
            analyst_name=analyst_name,
            human_approved=human_approved,
        )
        if not guard_res.allowed:
            raise MemoryPoisoningError(
                reason=guard_res.reason,
                violation_code=guard_res.violation_code or "LORA_TRAINING_POISONING",
            )

        timestamp = datetime.now(timezone.utc).isoformat()
        instruction = (
            "You are a Tier-2 SOC Specialist Agent. Analyze the provided security telemetry, "
            "correlate indicators of compromise (IoCs), and output an auditable triage verdict."
        )

        input_str = (
            json.dumps(raw_alert_input, sort_keys=True)
            if isinstance(raw_alert_input, dict)
            else str(raw_alert_input)
        )

        chosen_output = f"VERDICT: {analyst_verdict}. RATIONALE: {analyst_notes or 'Analyst confirmed operational assessment.'}"
        rejected_output = agent_hypothesis if is_override else ""

        entry = {
            "timestamp": timestamp,
            "incident_id": incident_id,
            "agent_role": agent_role,
            "is_override": is_override,
            "confidence": confidence,
            # SFT (Alpaca format)
            "instruction": instruction,
            "input": input_str,
            "output": chosen_output,
            # DPO Alignment format
            "chosen_output": chosen_output,
            "rejected_output": rejected_output,
        }

        with open(self.output_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry) + "\n")

        logger.info(f"LoRA feedback recorded for incident '{incident_id}' (override={is_override}) -> {self.output_path}")
        return entry

    def get_feedback_count(self) -> int:
        if not self.output_path.exists():
            return 0
        with open(self.output_path, "r", encoding="utf-8") as f:
            return sum(1 for line in f if line.strip())

    def get_recent_feedback(self, limit: int = 10) -> List[Dict[str, Any]]:
        if not self.output_path.exists():
            return []
        records = []
        with open(self.output_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    records.append(json.loads(line))
        return records[-limit:]


# Global singleton
lora_collector = LoRACollector()

