"""
Ledger Chain Verifier (N4 Signed Evidence Ledger).
Independently verifies the cryptographic hash chain and Ed25519 digital signatures
from Genesis to the tip, flagging any tampered, substituted, or corrupted entries.
"""

from dataclasses import dataclass, field
import hashlib
import json
from typing import List, Optional
from src.background_methods.n4_evidence_ledger.crypto_signer import CryptoSigner, ed25519_signer
from src.background_methods.n4_evidence_ledger.hash_chain import EvidenceLedger, LedgerEntry, evidence_ledger


@dataclass
class ChainVerificationResult:
    is_valid: bool
    total_entries_verified: int
    genesis_valid: bool
    hash_linkage_valid: bool
    signatures_valid: bool
    tampered_indices: List[int] = field(default_factory=list)
    failure_reason: Optional[str] = None
    tip_hash: Optional[str] = None


class LedgerVerifier:
    """
    Independent cryptographic auditor verifying evidence ledger integrity.
    Can be run periodically as a background job or queried via REST API.
    """

    def __init__(self, ledger: Optional[EvidenceLedger] = None, signer: Optional[CryptoSigner] = None):
        self.ledger = ledger or evidence_ledger
        self.signer = signer or ed25519_signer

    def verify_chain(self, entries: Optional[List[LedgerEntry]] = None) -> ChainVerificationResult:
        chain = entries if entries is not None else self.ledger.get_entries(limit=100000)

        if not chain:
            return ChainVerificationResult(
                is_valid=False,
                total_entries_verified=0,
                genesis_valid=False,
                hash_linkage_valid=False,
                signatures_valid=False,
                failure_reason="Ledger chain is empty.",
            )

        # 1. Verify Genesis Block
        genesis = chain[0]
        if genesis.index != 0 or genesis.previous_hash != EvidenceLedger.GENESIS_HASH:
            return ChainVerificationResult(
                is_valid=False,
                total_entries_verified=1,
                genesis_valid=False,
                hash_linkage_valid=False,
                signatures_valid=False,
                tampered_indices=[0],
                failure_reason="Genesis block is invalid or missing standard root hash.",
            )

        tampered_indices: List[int] = []

        # 2. Iterate each block and verify
        # a) Evidence Hash integrity
        # b) Block Hash calculation
        # c) Previous hash linkage h_i -> h_{i-1}
        # d) Ed25519 digital signature
        for i, entry in enumerate(chain):
            # Check sequential index
            if entry.index != i:
                tampered_indices.append(i)
                return ChainVerificationResult(
                    is_valid=False,
                    total_entries_verified=i + 1,
                    genesis_valid=True,
                    hash_linkage_valid=False,
                    signatures_valid=False,
                    tampered_indices=tampered_indices,
                    failure_reason=f"Non-sequential block index at position {i}: expected {i}, found {entry.index}",
                )

            # Check previous hash linkage (for i > 0)
            if i > 0:
                prev_entry = chain[i - 1]
                if entry.previous_hash != prev_entry.current_hash:
                    tampered_indices.append(i)
                    return ChainVerificationResult(
                        is_valid=False,
                        total_entries_verified=i + 1,
                        genesis_valid=True,
                        hash_linkage_valid=False,
                        signatures_valid=False,
                        tampered_indices=tampered_indices,
                        failure_reason=(
                            f"Broken hash chain link at block {i}: "
                            f"previous_hash '{entry.previous_hash}' != actual '{prev_entry.current_hash}'"
                        ),
                    )

            # Recalculate evidence hash
            computed_ev_hash = hashlib.sha256(
                json.dumps(entry.evidence_payload, sort_keys=True, default=str).encode("utf-8")
            ).hexdigest()
            if computed_ev_hash != entry.evidence_hash:
                tampered_indices.append(i)
                return ChainVerificationResult(
                    is_valid=False,
                    total_entries_verified=i + 1,
                    genesis_valid=True,
                    hash_linkage_valid=False,
                    signatures_valid=False,
                    tampered_indices=tampered_indices,
                    failure_reason=f"Evidence payload tampering detected at block {i}: hash mismatch.",
                )

            # Recalculate current block hash
            concat = f"{entry.index}|{entry.timestamp}|{entry.incident_id}|{entry.agent_id}|{entry.action}|{entry.evidence_hash}|{entry.previous_hash}"
            expected_block_hash = hashlib.sha256(concat.encode("utf-8")).hexdigest()
            if expected_block_hash != entry.current_hash:
                tampered_indices.append(i)
                return ChainVerificationResult(
                    is_valid=False,
                    total_entries_verified=i + 1,
                    genesis_valid=True,
                    hash_linkage_valid=False,
                    signatures_valid=False,
                    tampered_indices=tampered_indices,
                    failure_reason=f"Block hash integrity violation at block {i}: hash recomputation mismatch.",
                )

            # Verify Ed25519 signature
            sig_valid = self.signer.verify_signature(
                data=entry.current_hash.encode("utf-8"),
                signature_hex=entry.signature,
                public_key_hex=entry.signer_public_key,
            )
            if not sig_valid:
                tampered_indices.append(i)
                return ChainVerificationResult(
                    is_valid=False,
                    total_entries_verified=i + 1,
                    genesis_valid=True,
                    hash_linkage_valid=True,
                    signatures_valid=False,
                    tampered_indices=tampered_indices,
                    failure_reason=f"Cryptographic signature invalid at block {i}: forged or modified record.",
                )

        return ChainVerificationResult(
            is_valid=True,
            total_entries_verified=len(chain),
            genesis_valid=True,
            hash_linkage_valid=True,
            signatures_valid=True,
            tip_hash=chain[-1].current_hash,
        )


# Singleton instance
ledger_verifier = LedgerVerifier()
