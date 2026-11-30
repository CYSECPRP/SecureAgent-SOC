import tempfile
import pytest
from src.background_methods.n4_evidence_ledger.crypto_signer import CryptoSigner
from src.background_methods.n4_evidence_ledger.hash_chain import EvidenceLedger, LedgerEntry
from src.background_methods.n4_evidence_ledger.chain_verifier import LedgerVerifier


def test_ed25519_signer():
    with tempfile.TemporaryDirectory() as tmpdir:
        key_file = f"{tmpdir}/test_key.key"
        signer = CryptoSigner(key_path=key_file)
        pub_hex = signer.get_public_key_hex()
        assert len(pub_hex) == 64  # 32 bytes hex = 64 chars

        message = b"Incident INC-2026-001 confirmed critical"
        signature = signer.sign_bytes(message)
        assert len(signature) == 128  # 64 bytes hex = 128 chars

        # Verify valid signature
        assert signer.verify_signature(message, signature) is True
        # Verify modified message fails
        assert signer.verify_signature(b"Incident INC-2026-001 modified", signature) is False


def test_evidence_ledger_chain_and_verifier():
    with tempfile.TemporaryDirectory() as tmpdir:
        key_file = f"{tmpdir}/test_key.key"
        ledger_file = f"{tmpdir}/test_ledger.jsonl"

        signer = CryptoSigner(key_path=key_file)
        ledger = EvidenceLedger(storage_path=ledger_file, signer=signer)
        verifier = LedgerVerifier(ledger=ledger, signer=signer)

        # 1. Check Genesis Block
        assert ledger.get_total_count() == 1
        genesis = ledger.get_latest_entry()
        assert genesis.index == 0
        assert genesis.previous_hash == EvidenceLedger.GENESIS_HASH

        # 2. Append 3 evidence blocks
        e1 = ledger.append_entry(
            incident_id="INC-001",
            agent_id="phishing_agent",
            action="ANALYZE_HEADERS",
            evidence_payload={"spf_status": "fail", "dkim_status": "fail", "dmarc": "reject"},
        )
        assert e1.index == 1
        assert e1.previous_hash == genesis.current_hash

        e2 = ledger.append_entry(
            incident_id="INC-001",
            agent_id="malware_agent",
            action="VIRUSTOTAL_LOOKUP",
            evidence_payload={"sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "positives": 48},
        )
        assert e2.index == 2
        assert e2.previous_hash == e1.current_hash

        # 3. Verify intact chain
        result = verifier.verify_chain()
        assert result.is_valid is True
        assert result.total_entries_verified == 3
        assert result.genesis_valid is True
        assert result.hash_linkage_valid is True
        assert result.signatures_valid is True
        assert len(result.tampered_indices) == 0


def test_evidence_ledger_detects_tampering():
    with tempfile.TemporaryDirectory() as tmpdir:
        key_file = f"{tmpdir}/test_key.key"
        ledger_file = f"{tmpdir}/test_ledger.jsonl"

        signer = CryptoSigner(key_path=key_file)
        ledger = EvidenceLedger(storage_path=ledger_file, signer=signer)
        verifier = LedgerVerifier(ledger=ledger, signer=signer)

        # Append two entries
        ledger.append_entry("INC-100", "triage_agent", "IP_LOOKUP", {"ip": "1.2.3.4", "country": "RU"})
        ledger.append_entry("INC-100", "quality_checker", "VERIFY_DAG", {"score": 1.0})

        entries = [e for e in ledger.get_entries()]
        assert len(entries) == 3

        # Simulate adversarial insider attack: modify evidence payload of block 1 without re-signing
        entries[1].evidence_payload["ip"] = "8.8.8.8"  # Attacker changed attacker IP to Google DNS!

        result = verifier.verify_chain(entries)
        assert result.is_valid is False
        assert 1 in result.tampered_indices
        assert "tampering" in result.failure_reason.lower() or "violation" in result.failure_reason.lower()

