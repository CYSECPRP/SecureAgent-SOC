# Rules — N5 Automated Detection Rule Synthesizer

Method N5 automatically generates, validates, backtests, and deploys detection rules in the **Defensive Trinity** formats: Sigma, Suricata, and YARA.

---

## Files

### `rule_generator.py` — Rule Synthesizer
The `RuleGenerator` class synthesizes detection rules from verified attack IoCs:

- **`generate_sigma()`** — Generates Sigma rules (YAML format) for SIEM platforms
  - Populates: title, description, logsource, detection (selection + condition), level, tags (MITRE ATT&CK)
  - Supports IoC types: IP addresses, domains, hashes, email addresses, process names

- **`generate_suricata()`** — Generates Suricata/Snort IDS rules
  - Creates `alert` rules with content matching, flow directives, and SID assignment
  - Automatically formats multi-content rules for compound indicators

- **`generate_yara()`** — Generates YARA rules for file/binary scanning
  - Builds string definitions from IoC hashes, domains, and file names
  - Includes conditions with `any of them` or specific string combinations

- **`generate()`** — Unified interface: takes `incident_id`, `iocs` dict, and `rule_type`

### `syntax_validator.py` — Rule Syntax Validation
The `SyntaxValidator` validates generated rules before deployment:

- **`validate_sigma()`** — Parses YAML, checks required fields (title, logsource, detection, level)
- **`validate_suricata()`** — Regex-based validation of Suricata rule syntax (action, protocol, addressing, options)
- **`validate_yara()`** — Validates YARA structure (rule name, strings section, condition)
- Returns `ValidationResult` with `is_valid`, `errors[]`, and `warnings[]`

### `historical_replay.py` — Backtesting Engine
Validates rules against historical telemetry to measure effectiveness:

- **`backtest()`** — Runs a rule against stored alert history
- Returns: `true_positives`, `false_positives`, `matched_alerts`, `coverage_score`
- Uses vector similarity search (Qdrant) for semantic matching and exact IoC matching
