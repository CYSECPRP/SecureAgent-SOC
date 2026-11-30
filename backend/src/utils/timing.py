"""
High-Resolution Execution Timing & Profiling Utility for SecureAgent-SOC.
Tracks per-stage execution durations (ms) and total operation runtime (ms / s),
logs breakdowns, and records aggregates in an in-memory TimingRegistry.
"""

from contextlib import contextmanager
from datetime import datetime, timezone
import logging
import time
from typing import Any, Dict, List, Optional

logger = logging.getLogger("secureagent.timing")


class TimingRegistry:
    """Thread/async-friendly in-memory registry of recent and aggregate execution timings."""

    def __init__(self, max_recent: int = 200):
        self.max_recent = max_recent
        self._recent: List[Dict[str, Any]] = []
        self._aggregates: Dict[str, Dict[str, Any]] = {}

    def record(self, operation: str, report: Dict[str, Any]) -> None:
        total_ms = float(report.get("total_ms", 0.0))
        stages_ms = dict(report.get("stages_ms", {}))

        entry = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "operation": operation,
            "total_ms": total_ms,
            "total_seconds": round(total_ms / 1000.0, 4),
            "stages_ms": stages_ms,
        }
        self._recent.append(entry)
        if len(self._recent) > self.max_recent:
            self._recent = self._recent[-self.max_recent :]

        agg = self._aggregates.get(operation)
        if agg is None:
            self._aggregates[operation] = {
                "operation": operation,
                "count": 1,
                "total_accumulated_ms": round(total_ms, 3),
                "avg_ms": round(total_ms, 3),
                "min_ms": round(total_ms, 3),
                "max_ms": round(total_ms, 3),
                "last_total_ms": round(total_ms, 3),
                "last_stages_ms": stages_ms,
            }
        else:
            agg["count"] += 1
            agg["total_accumulated_ms"] = round(agg["total_accumulated_ms"] + total_ms, 3)
            agg["avg_ms"] = round(agg["total_accumulated_ms"] / agg["count"], 3)
            agg["min_ms"] = round(min(agg["min_ms"], total_ms), 3)
            agg["max_ms"] = round(max(agg["max_ms"], total_ms), 3)
            agg["last_total_ms"] = round(total_ms, 3)
            agg["last_stages_ms"] = stages_ms

    def get_summary(self) -> Dict[str, Dict[str, Any]]:
        return {k: dict(v) for k, v in self._aggregates.items()}

    def get_recent(self, limit: int = 50, operation: Optional[str] = None) -> List[Dict[str, Any]]:
        items = self._recent
        if operation:
            items = [item for item in items if item["operation"] == operation]
        if limit <= 0:
            return []
        return list(reversed(items[-limit:]))

    def clear(self) -> None:
        self._recent.clear()
        self._aggregates.clear()


timing_registry = TimingRegistry()


class ExecutionTimer:
    """
    Measures per-stage and total execution times using time.perf_counter().

    Usage:
        timer = ExecutionTimer("triage_alert")
        with timer.stage("db_lookup_ms"):
            ...
        report = timer.stop()
    """

    def __init__(self, operation: str, log: bool = True, register: bool = True):
        self.operation = operation
        self.log = log
        self.register = register
        self._start = time.perf_counter()
        self.stages_ms: Dict[str, float] = {}
        self._ended_ms: Optional[float] = None
        self._extra: Dict[str, Any] = {}

    @contextmanager
    def stage(self, name: str):
        t0 = time.perf_counter()
        try:
            yield
        finally:
            elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 3)
            self.stages_ms[name] = round(self.stages_ms.get(name, 0.0) + elapsed_ms, 3)

    def record_stage(self, name: str, elapsed_ms: float) -> None:
        self.stages_ms[name] = round(self.stages_ms.get(name, 0.0) + float(elapsed_ms), 3)

    def set_metadata(self, key: str, value: Any) -> None:
        self._extra[key] = value

    @property
    def total_ms(self) -> float:
        if self._ended_ms is not None:
            return self._ended_ms
        return round((time.perf_counter() - self._start) * 1000.0, 3)

    def stop(self) -> Dict[str, Any]:
        if self._ended_ms is None:
            self._ended_ms = round((time.perf_counter() - self._start) * 1000.0, 3)
        report = self.to_dict()
        if self.register:
            timing_registry.record(self.operation, report)
        if self.log:
            breakdown = ", ".join(f"{k}={v:.2f}ms" for k, v in self.stages_ms.items())
            logger.info(
                "[RUNTIME] %s | total=%.2fms (%.4fs) | breakdown: %s",
                self.operation,
                self._ended_ms,
                self._ended_ms / 1000.0,
                breakdown or "direct",
            )
        return report

    def to_dict(self) -> Dict[str, Any]:
        total = self.total_ms
        payload: Dict[str, Any] = {
            "operation": self.operation,
            "total_ms": total,
            "total_seconds": round(total / 1000.0, 4),
            "stages_ms": dict(self.stages_ms),
        }
        payload.update(self._extra)
        return payload
