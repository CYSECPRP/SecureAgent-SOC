"""
Phishing Specialist Tools.
Whitelisted in OPA for phishing_agent:
- extract_email_artifacts
- check_domain_reputation
- whois_lookup
- query_threat_intel
"""

import math
import re
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse
from src.tools.base import ToolDefinition


def calculate_entropy(text: str) -> float:
    """Calculate Shannon entropy of a string."""
    if not text:
        return 0.0
    freq = {}
    for c in text:
        freq[c] = freq.get(c, 0) + 1
    entropy = 0.0
    for count in freq.values():
        p = count / len(text)
        entropy -= p * math.log2(p)
    return round(entropy, 3)


def extract_email_artifacts(raw_payload: Dict[str, Any]) -> Dict[str, Any]:
    """Extract email headers, authentication flags (SPF, DKIM, DMARC), and embedded URLs."""
    email_text = raw_payload.get("email_text", "")
    headers = raw_payload.get("headers", {})

    # Extract all HTTP/HTTPS URLs
    url_pattern = r"https?://(?:[-\w.]|(?:%[\da-fA-F]{2}))+[^\s]*"
    found_urls = re.findall(url_pattern, email_text)

    # Detect deceptive urgent keywords
    urgent_keywords = ["urgent", "verify account", "suspended", "password reset", "wire transfer", "immediate action"]
    detected_keywords = [kw for kw in urgent_keywords if kw in email_text.lower()]

    # Extract SPF/DKIM
    spf_status = headers.get("spf", raw_payload.get("spf", "neutral"))
    dkim_status = headers.get("dkim", raw_payload.get("dkim", "none"))
    dmarc_status = headers.get("dmarc", raw_payload.get("dmarc", "none"))

    return {
        "sender": headers.get("from", raw_payload.get("sender", "unknown")),
        "subject": headers.get("subject", raw_payload.get("subject", "None")),
        "urls_found": found_urls,
        "url_count": len(found_urls),
        "spf_status": spf_status,
        "dkim_status": dkim_status,
        "dmarc_status": dmarc_status,
        "urgent_triggers": detected_keywords,
        "is_authentication_failed": (spf_status == "fail" or dkim_status == "fail"),
    }


def check_domain_reputation(domain: str) -> Dict[str, Any]:
    """Check domain Shannon entropy, suspicious TLDs, and typosquatting indicators."""
    domain_clean = domain.strip().lower()
    if "://" in domain_clean:
        domain_clean = urlparse(domain_clean).netloc

    entropy = calculate_entropy(domain_clean)
    suspicious_tlds = [".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq", ".buzz", ".live"]
    has_suspicious_tld = any(domain_clean.endswith(tld) for tld in suspicious_tlds)

    # Typosquatting / brand spoofing heuristics
    targets = ["paypal", "microsoft", "google", "apple", "wellsfargo", "amazon", "chase", "secure"]
    spoofed_brands = [b for b in targets if b in domain_clean and not domain_clean.endswith(f"{b}.com")]

    risk_score = 0.0
    if has_suspicious_tld:
        risk_score += 0.35
    if entropy > 3.8:
        risk_score += 0.35
    if spoofed_brands:
        risk_score += 0.40
    risk_score = min(round(risk_score, 2), 1.0)

    return {
        "domain": domain_clean,
        "entropy": entropy,
        "has_suspicious_tld": has_suspicious_tld,
        "spoofed_brands": spoofed_brands,
        "risk_score": risk_score,
        "verdict": "SUSPICIOUS" if risk_score >= 0.50 else "BENIGN",
    }


def whois_lookup(domain: str) -> Dict[str, Any]:
    """Lookup registration details and domain age."""
    domain_clean = domain.strip().lower()
    if "://" in domain_clean:
        domain_clean = urlparse(domain_clean).netloc

    # Simulated whois baseline
    is_newly_registered = any(term in domain_clean for term in ["login", "verify", "secure", "auth", "portal"])
    return {
        "domain": domain_clean,
        "registrar": "NameCheap Inc." if is_newly_registered else "MarkMonitor Inc.",
        "creation_age_days": 4 if is_newly_registered else 1850,
        "privacy_protected": True,
        "country": "US",
        "is_newly_registered": is_newly_registered,
    }


def query_threat_intel(indicator: str) -> Dict[str, Any]:
    """Check indicator reputation."""
    return {
        "indicator": indicator,
        "reputation": "MALICIOUS" if "attack" in indicator.lower() or "c2" in indicator.lower() else "UNKNOWN",
        "confidence": 0.85,
    }


# Export definitions
PHISHING_TOOLS = {
    "extract_email_artifacts": ToolDefinition(
        name="extract_email_artifacts",
        description="Extract email authentication headers (SPF, DKIM, DMARC), sender info, URLs, and urgent triggers.",
        parameters={
            "type": "object",
            "properties": {
                "raw_payload": {"type": "object", "description": "Raw email payload dictionary"}
            },
            "required": ["raw_payload"],
        },
        func=extract_email_artifacts,
    ),
    "check_domain_reputation": ToolDefinition(
        name="check_domain_reputation",
        description="Evaluate domain Shannon entropy, typosquatting, and suspicious top-level domains.",
        parameters={
            "type": "object",
            "properties": {
                "domain": {"type": "string", "description": "Domain name or URL to inspect"}
            },
            "required": ["domain"],
        },
        func=check_domain_reputation,
    ),
    "whois_lookup": ToolDefinition(
        name="whois_lookup",
        description="Lookup domain registration age, registrar, and privacy status.",
        parameters={
            "type": "object",
            "properties": {
                "domain": {"type": "string", "description": "Domain name"}
            },
            "required": ["domain"],
        },
        func=whois_lookup,
    ),
    "query_threat_intel": ToolDefinition(
        name="query_threat_intel",
        description="Query threat intelligence database for indicator reputation.",
        parameters={
            "type": "object",
            "properties": {
                "indicator": {"type": "string", "description": "Domain or URL indicator"}
            },
            "required": ["indicator"],
        },
        func=query_threat_intel,
    ),
}

