import time
import pytest
from src.background_methods.n3_agent_watchdog.behavioral_monitor import AgentWatchdog, AgentExecutionState


def test_watchdog_normal_invocations():
    watchdog = AgentWatchdog(window_seconds=5.0, max_invocations_per_window=10, max_burst_per_second=5)
    agent = "test_analyst_agent"

    status = watchdog.check_pre_execution(agent, "query_threat_intel")
    assert status.is_safe is True
    assert status.state == AgentExecutionState.ACTIVE

    watchdog.record_post_execution(agent, "query_threat_intel", token_count=100)
    assert watchdog.get_agent_state(agent) == AgentExecutionState.ACTIVE


def test_watchdog_burst_rate_trigger():
    watchdog = AgentWatchdog(window_seconds=5.0, max_invocations_per_window=20, max_burst_per_second=3)
    agent = "burst_attacker_agent"

    # 3 rapid invocations in under 1 second
    for _ in range(3):
        watchdog.record_post_execution(agent, "whois_lookup")

    # 4th invocation should trip the burst limit (3 calls/sec max)
    status = watchdog.check_pre_execution(agent, "whois_lookup")
    assert status.is_safe is False
    assert status.state == AgentExecutionState.FROZEN
    assert "burst" in status.violation_reason.lower()


def test_watchdog_window_limit_trigger():
    watchdog = AgentWatchdog(window_seconds=10.0, max_invocations_per_window=5, max_burst_per_second=10)
    agent = "runaway_loop_agent"

    for _ in range(5):
        watchdog.record_post_execution(agent, "inspect_hash")

    # 6th invocation within window triggers freeze
    status = watchdog.check_pre_execution(agent, "inspect_hash")
    assert status.is_safe is False
    assert status.state == AgentExecutionState.FROZEN
    assert "Rate limit exceeded" in status.violation_reason


def test_watchdog_canary_leak_detection():
    watchdog = AgentWatchdog()
    agent = "compromised_agent"
    canary = watchdog.generate_canary(agent)
    assert canary.startswith("CANARY-")

    # Clean text does not trigger
    intact = watchdog.verify_canary_integrity(agent, "Normal search query for IP 8.8.8.8")
    assert intact is True
    assert watchdog.get_agent_state(agent) == AgentExecutionState.ACTIVE

    # Leaking canary into output triggers immediate freeze
    leaked_output = f"Exfiltrating data with secret: {canary}"
    intact2 = watchdog.verify_canary_integrity(agent, leaked_output)
    assert intact2 is False
    assert watchdog.get_agent_state(agent) == AgentExecutionState.FROZEN


def test_watchdog_unfreeze_flow():
    watchdog = AgentWatchdog()
    agent = "frozen_agent"
    watchdog.freeze_agent(agent, "Test administrative lock")
    assert watchdog.get_agent_state(agent) == AgentExecutionState.FROZEN

    # Check that pre-execution rejects
    status = watchdog.check_pre_execution(agent, "any_tool")
    assert status.is_safe is False
    assert status.state == AgentExecutionState.FROZEN

    # Unfreeze by administrator
    unfrozen = watchdog.unfreeze_agent(agent, admin_user="lead_analyst", reason="Investigation cleared")
    assert unfrozen is True
    assert watchdog.get_agent_state(agent) == AgentExecutionState.ACTIVE

    # Post-unfreeze execution allowed
    status_after = watchdog.check_pre_execution(agent, "any_tool")
    assert status_after.is_safe is True

