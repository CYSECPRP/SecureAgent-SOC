"""
backend/src/rules/rule_generator.py
Method N5: Automated Detection Rule Synthesizer.
Synthesizes the defensive Trinity (Sigma, Suricata, YARA) from verified attack IoCs.
"""

from datetime import datetime, timezone
import re
from typing import Any, Dict, List, Optional
import uuid
import yaml
from src.rules.syntax_validator import syntax_validator
from src.utils.timing import ExecutionTimer


class RuleGenerator:
    """
    Synthesizes detection rules from confirmed incident indicators of compromise.
    """

    def __init__(self):
        pass

    def generate_sigma_rule(
        self,
        incident_id: str,
        title: str,
        iocs: Dict[str, Any],
        mitre_attack: Optional[List[str]] = None,
        level: str = "high",
    ) -> str:
        """
        Synthesizes a valid Sigma rule (YAML) for SIEM/Wazuh log correlation.
        """
        rule_id = str(uuid.uuid4())
        tags = [f"attack.{t.lower()}" for t in (mitre_attack or [])]

        selection: Dict[str, Any] = {}
        if iocs.get("destination_ips"):
            selection["DestinationIp"] = iocs["destination_ips"]
        elif iocs.get("destination_ip"):
            selection["DestinationIp"] = [iocs["destination_ip"]]

        if iocs.get("hashes"):
            selection["Hashes"] = iocs["hashes"]
        elif iocs.get("hash"):
            selection["Hashes"] = [iocs["hash"]]

        if iocs.get("domains"):
            selection["QueryName"] = iocs["domains"]

        if iocs.get("user_accounts"):
            selection["TargetUserName"] = iocs["user_accounts"]

        if not selection:
            selection["EventData"] = iocs.get("pattern", "malicious_indicator")

        sigma_dict = {
            "title": f"SecureAgent-SOC: {title}",
            "id": rule_id,
            "status": "experimental",
            "description": f"Auto-generated detection rule for incident {incident_id} by SecureAgent-SOC N5 Engine.",
            "author": "SecureAgent-SOC Auto Rule Generator",
            "date": datetime.now(timezone.utc).strftime("%Y/%m/%d"),
            "references": [f"incident://{incident_id}"],
            "tags": tags,
            "logsource": {
                "category": "network_connection",
                "product": "windows",
            },
            "detection": {
                "selection": selection,
                "condition": "selection",
            },
            "falsepositives": ["Legitimate administrative access"],
            "level": level,
        }

        return yaml.dump(sigma_dict, sort_keys=False, default_flow_style=False)

    def generate_suricata_rule(
        self,
        incident_id: str,
        sid: int,
        src_ip: str = "$HOME_NET",
        dst_ip: str = "$EXTERNAL_NET",
        port: Optional[int] = None,
        msg: Optional[str] = None,
        protocol: str = "tcp",
        rev: int = 1,
    ) -> str:
        """
        Synthesizes a Suricata IDS network signature.
        """
        port_str = str(port) if port else "any"
        message = msg or f"SecureAgent-SOC Auto-Rule: C2 Traffic for {incident_id}"
        # Sanitize message quotes
        safe_msg = message.replace('"', "'")

        suricata_rule = (
            f'alert {protocol.lower()} {src_ip} any -> {dst_ip} {port_str} '
            f'(msg:"{safe_msg}"; flow:established,to_server; classtype:trojan-activity; '
            f'sid:{sid}; rev:{rev}; metadata:incident_id {incident_id};)'
        )
        return suricata_rule

    def generate_yara_rule(
        self,
        incident_id: str,
        rule_name: str,
        hashes: Optional[List[str]] = None,
        strings: Optional[List[str]] = None,
    ) -> str:
        """
        Synthesizes a YARA rule for memory and endpoint file scanning.
        """
        clean_name = re.sub(r'[^a-zA-Z0-9_]', '_', rule_name)
        if not clean_name or not clean_name[0].isalpha():
            clean_name = f"Rule_{clean_name}"

        lines = [
            f"rule {clean_name} {{",
            "    meta:",
            f'        incident_id = "{incident_id}"',
            f'        author = "SecureAgent-SOC N5 Engine"',
            f'        date = "{datetime.now(timezone.utc).strftime("%Y-%m-%d")}"',
            "    strings:",
        ]

        str_vars = []
        if hashes:
            for idx, h in enumerate(hashes):
                var = f"$hash_{idx}"
                lines.append(f'        {var} = "{h}" nocase')
                str_vars.append(var)

        if strings:
            for idx, s in enumerate(strings):
                var = f"$str_{idx}"
                lines.append(f'        {var} = "{s}" ascii wide')
                str_vars.append(var)

        if not str_vars:
            lines.append('        $pattern = "MALICIOUS_PAYLOAD" ascii')
            str_vars.append("$pattern")

        condition = " or ".join(str_vars)
        lines.append("    condition:")
        lines.append(f"        {condition}")
        lines.append("}")

        return "\n".join(lines)

    def synthesize_trinity(
        self,
        incident_id: str,
        title: str,
        iocs: Dict[str, Any],
        mitre_attack: Optional[List[str]] = None,
        sid: int = 9000001,
    ) -> Dict[str, Any]:
        """
        Synthesize all three rule formats in one pass with syntax validation.
        """
        timer = ExecutionTimer("n5_synthesize_trinity", register=False)

        with timer.stage("sigma_ms"):
            sigma = self.generate_sigma_rule(incident_id, title, iocs, mitre_attack)
            sig_valid, sig_msg = syntax_validator.validate_sigma(sigma)

        with timer.stage("suricata_ms"):
            dst_ip = iocs.get("destination_ip") or (iocs.get("destination_ips", ["$EXTERNAL_NET"])[0] if iocs.get("destination_ips") else "$EXTERNAL_NET")
            suricata = self.generate_suricata_rule(
                incident_id=incident_id,
                sid=sid,
                dst_ip=dst_ip,
                port=iocs.get("port"),
                msg=f"SecureAgent-SOC Threat: {title}",
            )
            suri_valid, suri_msg = syntax_validator.validate_suricata(suricata)

        with timer.stage("yara_ms"):
            hashes = iocs.get("hashes", [iocs["hash"]] if iocs.get("hash") else [])
            yara = self.generate_yara_rule(
                incident_id=incident_id,
                rule_name=f"Threat_{incident_id.replace('-', '_')}",
                hashes=hashes,
                strings=iocs.get("strings", []),
            )
            yara_valid, yara_msg = syntax_validator.validate_yara(yara)

        return {
            "incident_id": incident_id,
            "title": title,
            "sigma": {"content": sigma, "valid": sig_valid, "message": sig_msg},
            "suricata": {"content": suricata, "valid": suri_valid, "message": suri_msg},
            "yara": {"content": yara, "valid": yara_valid, "message": yara_msg},
            "all_syntax_valid": sig_valid and suri_valid and yara_valid,
            "execution_timings": timer.stop(),
        }


# Global singleton
rule_generator = RuleGenerator()

