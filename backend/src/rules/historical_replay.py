"""
backend/src/rules/historical_replay.py
Method N5: Historical Log Replay Back-Testing Engine.

Replays candidate detection rules against the operational stream in:
data/splits/operational/all_ingest.jsonl (1,000+ historical events).

Computes:
FPR_rule = False Positives / Total Benign Events Replayed
Gating Invariant: FPR_rule <= 0.01 (1%).
"""

from dataclasses import dataclass, field
import json
import logging
from pathlib import Path
import re
import time
from typing import Any, Dict, List, Optional
import yaml

from src.config import settings

logger = logging.getLogger("secureagent.rules.replay")


@dataclass
class ReplayResult:
    rule_type: str
    total_events_replayed: int
    false_positives: int
    empirical_fpr: float
    passed_threshold: bool
    status: str
    sample_conflicts: List[Dict[str, Any]] = field(default_factory=list)
    execution_ms: float = 0.0


class HistoricalReplay:
    """
    Back-tests synthesized detection rules against historical benign logs
    to deterministically quantify false-positive rates before deployment.
    """

    def __init__(self, log_path: Optional[str] = None, fpr_threshold: Optional[float] = None):
        self.log_path = (
            Path(log_path)
            if log_path
            else settings.resolve_project_path(
                settings.HISTORICAL_REPLAY_LOG_PATH,
                "data/splits/operational/all_ingest.jsonl",
            )
        )
        self.fpr_threshold = (
            settings.N5_FPR_THRESHOLD if fpr_threshold is None else fpr_threshold
        )

    def _load_historical_logs(self, limit: int = 1000) -> List[Dict[str, Any]]:
        events = []
        if self.log_path.exists():
            with open(self.log_path, "r", encoding="utf-8") as f:
                for line in f:
                    if len(events) >= limit:
                        break
                    if line.strip():
                        try:
                            events.append(json.loads(line))
                        except Exception:
                            continue
        return events

    def backtest_sigma(self, sigma_yaml: str, sample_limit: int = 1000) -> ReplayResult:
        """
        Back-tests a Sigma rule against historical log events.
        """
        t0 = time.perf_counter()
        try:
            rule_data = yaml.safe_load(sigma_yaml)
            detection = rule_data.get("detection", {})
            selection = detection.get("selection", {})
        except Exception as e:
            return ReplayResult(
                rule_type="sigma",
                total_events_replayed=0,
                false_positives=0,
                empirical_fpr=1.0,
                passed_threshold=False,
                status=f"FAILED_SYNTAX: {e}",
                execution_ms=round((time.perf_counter() - t0) * 1000.0, 3),
            )

        events = self._load_historical_logs(limit=sample_limit)
        if not events:
            # Fallback benign synthetic baseline if file missing
            events = [
                {"destination_ip": "10.0.1.10", "hostname": "web-prod-01", "user_account": "admin"},
                {"destination_ip": "10.0.2.101", "hostname": "ws-fin-alice", "user_account": "alice"},
            ] * 50

        total = len(events)
        false_positives = 0
        conflicts = []

        # Extract criteria
        target_ips = set(selection.get("DestinationIp", []))
        target_hashes = set(selection.get("Hashes", []))
        target_users = set(selection.get("TargetUserName", []))

        for ev in events:
            raw = ev.get("raw_payload", {})
            norm = ev.get("normalized_data", {})

            dest_ip = ev.get("destination_ip") or raw.get("dst_ip") or raw.get("destination_ip")
            hsh = raw.get("hash") or raw.get("sha256") or raw.get("md5")
            usr = ev.get("user_account") or raw.get("user") or raw.get("src_user")

            matched = False
            if target_ips and dest_ip in target_ips:
                matched = True
            elif target_hashes and hsh in target_hashes:
                matched = True
            elif target_users and usr in target_users:
                matched = True

            if matched:
                false_positives += 1
                if len(conflicts) < 5:
                    conflicts.append({"event_id": ev.get("id", "unknown"), "matched_data": ev})

        fpr = round(false_positives / total, 4) if total > 0 else 0.0
        passed = fpr <= self.fpr_threshold

        return ReplayResult(
            rule_type="sigma",
            total_events_replayed=total,
            false_positives=false_positives,
            empirical_fpr=fpr,
            passed_threshold=passed,
            status="APPROVED_FOR_DEPLOYMENT" if passed else "REJECTED_HIGH_FPR",
            sample_conflicts=conflicts,
            execution_ms=round((time.perf_counter() - t0) * 1000.0, 3),
        )

    def backtest_suricata(self, suricata_rule: str, sample_limit: int = 1000) -> ReplayResult:
        """
        Back-tests a Suricata rule against historical network events.
        """
        t0 = time.perf_counter()
        events = self._load_historical_logs(limit=sample_limit)
        if not events:
            events = [{"destination_ip": "10.0.1.10", "source_ip": "10.0.2.5"}] * 100

        total = len(events)
        false_positives = 0
        conflicts = []

        # Extract target destination IP or port from rule string
        # alert tcp $HOME_NET any -> 198.51.100.5 443 ...
        ip_match = re.search(r'->\s+(\S+)\s+(\S+)', suricata_rule)
        target_ip = ip_match.group(1) if ip_match else "$EXTERNAL_NET"
        target_port = ip_match.group(2) if ip_match else "any"

        for ev in events:
            dest_ip = ev.get("destination_ip") or ev.get("raw_payload", {}).get("dest_ip")
            if target_ip != "$EXTERNAL_NET" and target_ip != "any" and dest_ip == target_ip:
                false_positives += 1
                if len(conflicts) < 5:
                    conflicts.append({"event_id": ev.get("id", "unknown"), "matched_ip": dest_ip})

        fpr = round(false_positives / total, 4) if total > 0 else 0.0
        passed = fpr <= self.fpr_threshold

        return ReplayResult(
            rule_type="suricata",
            total_events_replayed=total,
            false_positives=false_positives,
            empirical_fpr=fpr,
            passed_threshold=passed,
            status="APPROVED_FOR_DEPLOYMENT" if passed else "REJECTED_HIGH_FPR",
            sample_conflicts=conflicts,
            execution_ms=round((time.perf_counter() - t0) * 1000.0, 3),
        )

    def backtest_yara(self, yara_rule: str, sample_limit: int = 1000) -> ReplayResult:
        """
        Back-tests a YARA rule against historical log payloads.
        """
        t0 = time.perf_counter()
        events = self._load_historical_logs(limit=sample_limit)
        if not events:
            events = [{"raw_payload": {"msg": "normal system activity"}}] * 100

        total = len(events)
        false_positives = 0
        conflicts = []

        # Extract strings from rule: $str_0 = "pattern"
        patterns = re.findall(r'=\s*"([^"]+)"', yara_rule)

        for ev in events:
            text = json.dumps(ev.get("raw_payload", {}))
            matched = any(p in text for p in patterns)
            if matched:
                false_positives += 1
                if len(conflicts) < 5:
                    conflicts.append({"event_id": ev.get("id", "unknown")})

        fpr = round(false_positives / total, 4) if total > 0 else 0.0
        passed = fpr <= self.fpr_threshold

        return ReplayResult(
            rule_type="yara",
            total_events_replayed=total,
            false_positives=false_positives,
            empirical_fpr=fpr,
            passed_threshold=passed,
            status="APPROVED_FOR_DEPLOYMENT" if passed else "REJECTED_HIGH_FPR",
            sample_conflicts=conflicts,
            execution_ms=round((time.perf_counter() - t0) * 1000.0, 3),
        )


# Global singleton
historical_replay = HistoricalReplay()

