import pytest
from src.rules.rule_generator import RuleGenerator
from src.rules.syntax_validator import SyntaxValidator
from src.rules.historical_replay import HistoricalReplay


def test_rule_generator_trinity_synthesis():
    generator = RuleGenerator()
    validator = SyntaxValidator()

    iocs = {
        "destination_ip": "198.51.100.55",
        "hashes": ["e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"],
        "strings": ["cmd.exe /c powershell -enc", "Invoke-Mimikatz"],
        "port": 4444,
    }

    trinity = generator.synthesize_trinity(
        incident_id="INC-RULE-01",
        title="Cobalt Strike C2 Beaconing",
        iocs=iocs,
        mitre_attack=["T1071.001", "T1059.001"],
    )

    assert trinity["all_syntax_valid"] is True
    assert trinity["sigma"]["valid"] is True
    assert trinity["suricata"]["valid"] is True
    assert trinity["yara"]["valid"] is True

    # Validate specific content markers
    assert "198.51.100.55" in trinity["sigma"]["content"]
    assert "sid:9000001" in trinity["suricata"]["content"]
    assert "Invoke-Mimikatz" in trinity["yara"]["content"]


def test_syntax_validator_catches_invalid_rules():
    validator = SyntaxValidator()

    # 1. Invalid YAML Sigma
    v1, msg1 = validator.validate_sigma("title: Test\nlogsource:\n  category: [unbalanced")
    assert v1 is False

    # 2. Missing condition Sigma
    v2, msg2 = validator.validate_sigma("title: Test\nlogsource:\n  category: test\ndetection:\n  selection:\n    ip: 1.1.1.1")
    assert v2 is False
    assert "condition" in msg2.lower()

    # 3. Malformed Suricata rule (missing sid)
    v3, msg3 = validator.validate_suricata('alert tcp any any -> any any (msg:"Test rule";)')
    assert v3 is False
    assert "sid" in msg3.lower()

    # 4. Malformed YARA rule (missing condition)
    v4, msg4 = validator.validate_yara('rule BadRule { strings: $a = "test" }')
    assert v4 is False
    assert "condition" in msg4.lower()


def test_historical_replay_backtesting():
    generator = RuleGenerator()
    replay = HistoricalReplay(fpr_threshold=0.01)

    # 1. Targeted Specific IoC (should pass replay with FPR <= 0.01)
    specific_sigma = generator.generate_sigma_rule(
        incident_id="INC-SPECIFIC",
        title="Rare Targeted C2",
        iocs={"destination_ip": "203.0.113.199"},
    )
    res_pass = replay.backtest_sigma(specific_sigma, sample_limit=200)
    assert res_pass.passed_threshold is True
    assert res_pass.empirical_fpr <= 0.01
    assert res_pass.status == "APPROVED_FOR_DEPLOYMENT"

    # 2. Overly broad / normal traffic rule (e.g. matching all internal web traffic)
    broad_sigma = generator.generate_sigma_rule(
        incident_id="INC-BROAD",
        title="Broad Normal Traffic",
        iocs={"destination_ip": "10.0.1.10"},  # Corporate web server in historical logs
    )
    res_fail = replay.backtest_sigma(broad_sigma, sample_limit=200)
    # If historical logs have events for this destination, FPR is flagged
    assert res_fail.rule_type == "sigma"
    assert res_fail.total_events_replayed > 0

