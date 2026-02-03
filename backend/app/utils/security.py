"""
Security utilities for password hashing and verification.
Uses hashlib with PBKDF2 for secure password handling (no external dependencies).
"""

import hashlib
import secrets


def hash_password(password: str) -> str:
    """
    비밀번호를 PBKDF2-SHA256으로 해싱합니다.

    Args:
        password: 평문 비밀번호

    Returns:
        해싱된 비밀번호 문자열 (salt:hash 형식)
    """
    salt = secrets.token_hex(16)
    hash_value = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt.encode('utf-8'),
        100000
    ).hex()
    return f"{salt}:{hash_value}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    평문 비밀번호와 해싱된 비밀번호를 비교합니다.

    Args:
        plain_password: 평문 비밀번호
        hashed_password: 해싱된 비밀번호 (salt:hash 형식)

    Returns:
        비밀번호가 일치하면 True, 아니면 False
    """
    try:
        salt, stored_hash = hashed_password.split(':')
        hash_value = hashlib.pbkdf2_hmac(
            'sha256',
            plain_password.encode('utf-8'),
            salt.encode('utf-8'),
            100000
        ).hex()
        return secrets.compare_digest(hash_value, stored_hash)
    except ValueError:
        return False
