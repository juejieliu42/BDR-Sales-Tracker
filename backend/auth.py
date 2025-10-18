
import base64
import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict

from fastapi import HTTPException

DEFAULT_TOKEN_TTL_MINUTES = int(os.environ.get('AUTH_TOKEN_TTL_MINUTES', '720'))
SECRET_KEY = os.environ.get('AUTH_SECRET_KEY', 'change-me')


def _b64encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')


def _b64decode(data: str) -> bytes:
    padding = '=' * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def hash_password(password: str) -> str:
    if not password:
        raise ValueError('Password must not be empty')
    salt = secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 120_000)
    return f"{salt.hex()}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, hash_hex = stored_hash.split('$')
    except ValueError:
        return False
    salt = bytes.fromhex(salt_hex)
    derived = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 120_000)
    return hmac.compare_digest(derived.hex(), hash_hex)


def create_access_token(subject: str, extra_claims: Dict[str, Any] | None = None, ttl: timedelta | None = None) -> str:
    if ttl is None:
        ttl = timedelta(minutes=DEFAULT_TOKEN_TTL_MINUTES)
    expires_at = datetime.now(timezone.utc) + ttl
    header = {'alg': 'HS256', 'typ': 'JWT'}
    payload = {'sub': subject, 'exp': int(expires_at.timestamp())}
    if extra_claims:
        payload.update(extra_claims)

    segments = [
        _b64encode(json.dumps(header, separators=(',', ':'), ensure_ascii=False).encode('utf-8')),
        _b64encode(json.dumps(payload, separators=(',', ':'), ensure_ascii=False).encode('utf-8')),
    ]
    signed_part = '.'.join(segments).encode('utf-8')
    signature = hmac.new(SECRET_KEY.encode('utf-8'), signed_part, hashlib.sha256).digest()
    segments.append(_b64encode(signature))
    return '.'.join(segments)


def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        header_b64, payload_b64, signature_b64 = token.split('.')
        signed_part = f"{header_b64}.{payload_b64}".encode('utf-8')
    except ValueError as exc:
        raise HTTPException(status_code=401, detail='Invalid token format') from exc

    expected_sig = hmac.new(SECRET_KEY.encode('utf-8'), signed_part, hashlib.sha256).digest()
    actual_sig = _b64decode(signature_b64)
    if not hmac.compare_digest(expected_sig, actual_sig):
        raise HTTPException(status_code=401, detail='Invalid token signature')

    payload = json.loads(_b64decode(payload_b64))
    exp = payload.get('exp')
    if exp is None:
        raise HTTPException(status_code=401, detail='Token missing expiration')
    if datetime.now(timezone.utc).timestamp() > float(exp):
        raise HTTPException(status_code=401, detail='Token expired')
    return payload
