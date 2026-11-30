# Tools — Specialist Agent Tool Definitions

Implements the domain-specific tools available to each specialist agent. All tools are gated by **SC2 OPA policies** (role-based access control) and executed through the `execute_secure_tool()` wrapper.

---

## Architecture

### `base.py` — Tool Framework
- **`ToolDefinition`** — Dataclass defining a tool: `name`, `description`, `parameters` (JSON Schema), `func` (callable)
- **`ToolResult`** — Execution result: `success`, `data`, `evidence_node` (optional `EvidenceNode`)
- **`EvidenceNode`** — Structured evidence artifact with: `id`, `title`, `tool_name`, `details`, `is_verified`, `provenance`
- **`execute_secure_tool()`** — Secure execution wrapper:
  1. Checks OPA `tool_access` policy (is this agent allowed to use this tool?)
  2. Checks OPA `taint_lineage` policy (is taint score acceptable for this tool?)
  3. Executes the tool function
  4. Wraps output in `EvidenceNode` with full provenance metadata
  5. Logs to N4 evidence ledger

---

## Tool Sets

### `triage_tools.py` — Triage Agent Tools
| Tool | Function | Description |
|------|----------|-------------|
| `query_cmdb` | `query_cmdb()` | Looks up host metadata from CMDB (N1 graph): IP, hostname, subnet, OS, criticality, ports |
| `check_firewall_rule` | `check_firewall_rule()` | Validates lateral movement path using N1 path validator |
| `inspect_network_session` | `inspect_network_session()` | Inspects network flow statistics between two IPs |
| `enrich_ip` | `enrich_ip()` | Enriches IP with ASN, geolocation, internal/external classification |

### `phishing_tools.py` — Phishing Agent Tools
| Tool | Function | Description |
|------|----------|-------------|
| `whois_lookup` | `whois_lookup()` | Domain WHOIS registration data, registrar, creation date |
| `check_domain_reputation` | `check_domain_reputation()` | Domain age, entropy, TLD risk, typosquat detection |
| `extract_email_artifacts` | `extract_email_artifacts()` | Extracts URLs, domains, IPs, SPF/DKIM status from email headers |
| `query_threat_intel` | `query_threat_intel()` | Cross-references extracted IoCs against threat feeds |

### `malware_tools.py` — Malware Agent Tools
| Tool | Function | Description |
|------|----------|-------------|
| `check_virustotal` | `check_virustotal()` | Simulated VirusTotal lookup for file hash reputation |
| `sandbox_detonation` | `sandbox_detonation()` | Simulated sandbox execution analysis (behaviors, network activity) |
| `query_yara` | `query_yara()` | Matches file hash against YARA rule database |
| `inspect_hash` | `inspect_hash()` | Returns hash metadata and known malware family associations |

### `intel_tools.py` — Threat Intel Agent Tools
| Tool | Function | Description |
|------|----------|-------------|
| `query_feodo_c2` | `query_feodo_c2()` | Checks IP against Feodo Tracker C2 botnet database |
| `query_mitre_attack` | `query_mitre_attack()` | Maps indicators to MITRE ATT&CK techniques and tactics |
| `correlate_campaign` | `correlate_campaign()` | Cross-references IoCs to identify related attack campaigns |
| `query_threat_intel` | `query_threat_intel()` | Queries aggregated threat intelligence feeds |
