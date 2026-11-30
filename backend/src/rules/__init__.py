"""
backend/src/rules/__init__.py
Method N5: Auto Rule Generator with Historical Back-Testing.
"""

from src.rules.rule_generator import RuleGenerator, rule_generator
from src.rules.syntax_validator import SyntaxValidator, syntax_validator
from src.rules.historical_replay import HistoricalReplay, historical_replay, ReplayResult

__all__ = [
    "RuleGenerator",
    "rule_generator",
    "SyntaxValidator",
    "syntax_validator",
    "HistoricalReplay",
    "historical_replay",
    "ReplayResult",
]

