"""
Cryptographic Signing Service (N4 Signed Evidence Ledger).
Generates and manages asymmetric Ed25519 keypairs for cryptographic signing of ledger entries.
Uses cryptography.hazmat.primitives.asymmetric.ed25519.
"""

import os
from pathlib import Path
from typing import Optional
from cryptography.hazmat.primitives.asymmetric import ed25519
from cryptography.hazmat.primitives import serialization
from src.config import settings


class CryptoSigner:
    """
    Ed25519 asymmetric signature service.
    Signs hash ledger blocks with private key. Verification uses the public key.
    """

    def __init__(self, key_path: Optional[str] = None):
        self.key_path = (
            Path(key_path)
            if key_path
            else settings.resolve_project_path(
                settings.LEDGER_KEY_PATH,
                "data/keys/ed25519_ledger.key",
            )
        )
        self._private_key: ed25519.Ed25519PrivateKey
        self._public_key: ed25519.Ed25519PublicKey
        self._init_keys()

    def _init_keys(self):
        if self.key_path.exists():
            with open(self.key_path, "rb") as f:
                self._private_key = serialization.load_pem_private_key(f.read(), password=None)
        else:
            self.key_path.parent.mkdir(parents=True, exist_ok=True)
            self._private_key = ed25519.Ed25519PrivateKey.generate()
            pem = self._private_key.private_bytes(
                encoding=serialization.Encoding.PEM,
                format=serialization.PrivateFormat.PKCS8,
                encryption_algorithm=serialization.NoEncryption(),
            )
            with open(self.key_path, "wb") as f:
                f.write(pem)

        self._public_key = self._private_key.public_key()

    def get_public_key_hex(self) -> str:
        raw_pub = self._public_key.public_bytes(
            encoding=serialization.Encoding.Raw,
            format=serialization.PublicFormat.Raw,
        )
        return raw_pub.hex()

    def sign_bytes(self, data: bytes) -> str:
        """Sign bytes using Ed25519 and return hexadecimal string signature."""
        sig = self._private_key.sign(data)
        return sig.hex()

    def sign_string(self, text: str) -> str:
        return self.sign_bytes(text.encode("utf-8"))

    def verify_signature(self, data: bytes, signature_hex: str, public_key_hex: Optional[str] = None) -> bool:
        """Verify Ed25519 signature."""
        try:
            sig_bytes = bytes.fromhex(signature_hex)
            if public_key_hex:
                pub_key = ed25519.Ed25519PublicKey.from_public_bytes(bytes.fromhex(public_key_hex))
            else:
                pub_key = self._public_key
            pub_key.verify(sig_bytes, data)
            return True
        except Exception:
            return False


# Singleton instance
ed25519_signer = CryptoSigner()
