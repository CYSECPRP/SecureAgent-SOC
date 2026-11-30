"""
backend/src/rules/syntax_validator.py
Syntax & Grammar Validator for Synthesized Detection Rules.
Validates Sigma (YAML), Suricata (.rules), and YARA (.yar) specifications.
"""

import re
from typing import Dict, List, Tuple
import yaml


class SyntaxValidator:
    """
    Validates synthesized rules for grammatical and schema correctness
    prior to historical back-testing replay or deployment.
    """

    SURICATA_PATTERN = re.compile(
        r'^(alert|drop|pass|reject)\s+(tcp|udp|icmp|ip|http|dns|tls)\s+(\S+)\s+(\S+)\s+->\s+(\S+)\s+(\S+)\s+\((.*)\)$',
        re.IGNORECASE,
    )

    YARA_HEADER_PATTERN = re.compile(
        r'rule\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\{',
        re.MULTILINE,
    )

    def validate_sigma(self, yaml_content: str) -> Tuple[bool, str]:
        """Validate Sigma YAML rule against official schema requirements."""
        try:
            data = yaml.safe_load(yaml_content)
            if not isinstance(data, dict):
                return False, "Sigma rule content must be a valid YAML mapping."

            required_fields = ["title", "logsource", "detection"]
            missing = [f for f in required_fields if f not in data]
            if missing:
                return False, f"Missing required Sigma fields: {', '.join(missing)}"

            detection = data.get("detection")
            if not isinstance(detection, dict):
                return False, "'detection' block must be a dictionary."

            if "condition" not in detection and "condition" not in data:
                return False, "Sigma rule must specify a 'condition' in detection block."

            return True, "Sigma YAML syntax and schema valid."
        except yaml.YAMLError as e:
            return False, f"YAML parse error: {str(e)}"
        except Exception as e:
            return False, f"Sigma validation error: {str(e)}"

    def validate_suricata(self, rule_content: str) -> Tuple[bool, str]:
        """Validate Suricata IDS signature rule."""
        rule_str = rule_content.strip()
        # Strip comments
        lines = [line.strip() for line in rule_str.splitlines() if line.strip() and not line.strip().startswith("#")]
        if not lines:
            return False, "Empty Suricata rule string."

        line = lines[0]
        match = self.SURICATA_PATTERN.match(line)
        if not match:
            return False, "Suricata rule does not match standard signature format: 'action proto src sport -> dst dport (options)'."

        options = match.group(7)
        if "msg:" not in options:
            return False, "Suricata options missing required 'msg:\"...\";' keyword."
        if "sid:" not in options:
            return False, "Suricata options missing required 'sid:XXXX;' identifier."

        return True, "Suricata rule syntax valid."

    def validate_yara(self, yara_content: str) -> Tuple[bool, str]:
        """Validate YARA rule syntax."""
        text = yara_content.strip()
        if not self.YARA_HEADER_PATTERN.search(text):
            return False, "YARA rule missing valid 'rule <RuleName> {' header declaration."

        if "condition:" not in text:
            return False, "YARA rule missing required 'condition:' section."

        if not text.rstrip().endswith("}"):
            return False, "YARA rule must end with closing brace '}'."

        return True, "YARA rule syntax valid."


# Global singleton
syntax_validator = SyntaxValidator()
