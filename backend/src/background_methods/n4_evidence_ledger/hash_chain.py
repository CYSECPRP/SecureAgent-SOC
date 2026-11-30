"""
Signed Evidence Ledger (N4 Signed Evidence Ledger).
Append-only cryptographic hash chain where each entry R_i is hashed:
h_i = SHA-256(index || timestamp || incident_id || agent_id || action || evidence_hash || h_{i-1})
and signed with an Ed25519 digital signature.
"""

from dataclasses import dataclass, asdict
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
from typing import Any, Dict, List, Optional
from src.config import settings
from src.background_methods.n4_evidence_ledger.crypto_signer import CryptoSigner, ed25519_signer


@dataclass
class LedgerEntry:
    index: int
    timestamp: str
    incident_id: str
    agent_id: str
    action: str
    evidence_payload: Dict[str, Any]
    evidence_hash: str
    previous_hash: str
    current_hash: str
    signature: str
    signer_public_key: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class EvidenceLedger:
    """
    Append-only tamper-evident cryptographic evidence ledger.
    Guarantees forensic integrity and non-repudiation of all specialist actions and claims.
    """

    GENESIS_HASH = "0000000000000000000000000000000000000000000000000000000000000000"

    def __init__(self, storage_path: Optional[str] = None, signer: Optional[CryptoSigner] = None):
        self.signer = signer or ed25519_signer
        self.storage_path = (
            Path(storage_path)
            if storage_path
            else settings.resolve_project_path(
                settings.EVIDENCE_LEDGER_PATH,
                "data/ledger/evidence_ledger.jsonl",
            )
        )
        self.storage_path.parent.mkdir(parents=True, exist_ok=True)
        self._entries: List[LedgerEntry] = []
        self._load_or_init_chain()

    def _compute_evidence_hash(self, payload: Dict[str, Any]) -> str:
        serialized = json.dumps(payload, sort_keys=True, default=str).encode("utf-8")
        return hashlib.sha256(serialized).hexdigest()

    def _compute_block_hash(
        self,
        index: int,
        timestamp: str,
        incident_id: str,
        agent_id: str,
        action: str,
        evidence_hash: str,
        previous_hash: str,
    ) -> str:
        concat = f"{index}|{timestamp}|{incident_id}|{agent_id}|{action}|{evidence_hash}|{previous_hash}"
        return hashlib.sha256(concat.encode("utf-8")).hexdigest()

    def _load_or_init_chain(self):
        if self.storage_path.exists() and self.storage_path.stat().st_size > 0:
            with open(self.storage_path, "r", encoding="utf-8") as f:
                for line in f:
                    if line.strip():
                        data = json.loads(line)
                        entry = LedgerEntry(**data)
                        self._entries.append(entry)
        else:
            # Initialize Genesis Block (Block 0)
            genesis_time = "2026-01-01T00:00:00Z"
            ev_hash = self._compute_evidence_hash({"genesis": "SecureAgent-SOC Genesis Block"})
            block_hash = self._compute_block_hash(
                index=0,
                timestamp=genesis_time,
                incident_id="GENESIS",
                agent_id="SYSTEM",
                action="INITIALIZE_LEDGER",
                evidence_hash=ev_hash,
                previous_hash=self.GENESIS_HASH,
            )
            sig = self.signer.sign_string(block_hash)
            genesis = LedgerEntry(
                index=0,
                timestamp=genesis_time,
                incident_id="GENESIS",
                agent_id="SYSTEM",
                action="INITIALIZE_LEDGER",
                evidence_payload={"genesis": "SecureAgent-SOC Genesis Block"},
                evidence_hash=ev_hash,
                previous_hash=self.GENESIS_HASH,
                current_hash=block_hash,
                signature=sig,
                signer_public_key=self.signer.get_public_key_hex(),
            )
            self._entries.append(genesis)
            self._save_entry_to_disk(genesis)

    def _save_entry_to_disk(self, entry: LedgerEntry):
        with open(self.storage_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry.to_dict()) + "\n")

    def append_entry(
        self,
        incident_id: str,
        agent_id: str,
        action: str,
        evidence_payload: Dict[str, Any],
    ) -> LedgerEntry:
        """Append a new verified evidence record to the hash chain."""
        last_entry = self._entries[-1]
        new_index = last_entry.index + 1
        timestamp = datetime.now(timezone.utc).isoformat()
        previous_hash = last_entry.current_hash

        evidence_hash = self._compute_evidence_hash(evidence_payload)
        current_hash = self._compute_block_hash(
            index=new_index,
            timestamp=timestamp,
            incident_id=incident_id,
            agent_id=agent_id,
            action=action,
            evidence_hash=evidence_hash,
            previous_hash=previous_hash,
        )
        signature = self.signer.sign_string(current_hash)

        new_entry = LedgerEntry(
            index=new_index,
            timestamp=timestamp,
            incident_id=incident_id,
            agent_id=agent_id,
            action=action,
            evidence_payload=evidence_payload,
            evidence_hash=evidence_hash,
            previous_hash=previous_hash,
            current_hash=current_hash,
            signature=signature,
            signer_public_key=self.signer.get_public_key_hex(),
        )

        self._entries.append(new_entry)
        self._save_entry_to_disk(new_entry)
        return new_entry

    def get_entries(self, limit: int = 100, offset: int = 0) -> List[LedgerEntry]:
        return self._entries[offset : offset + limit]

    def get_total_count(self) -> int:
        return len(self._entries)

    def get_latest_entry(self) -> Optional[LedgerEntry]:
        return self._entries[-1] if self._entries else None


# Singleton instance
evidence_ledger = EvidenceLedger()
