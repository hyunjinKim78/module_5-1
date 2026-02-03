"""JWT 토큰 관리 유틸리티 (PyJWT 사용)"""

import os
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt

# 설정
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30


def create_access_token(
    data: dict[str, Any], expires_delta: timedelta | None = None
) -> str:
    """
    JWT 액세스 토큰을 생성합니다.

    Args:
        data: 토큰에 포함할 데이터 (payload)
        expires_delta: 토큰 만료 시간. None이면 기본값 30분 사용

    Returns:
        인코딩된 JWT 토큰 문자열
    """
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

    return encoded_jwt


def verify_token(token: str) -> dict[str, Any] | None:
    """
    JWT 토큰을 검증하고 payload를 반환합니다.

    Args:
        token: 검증할 JWT 토큰 문자열

    Returns:
        유효한 토큰이면 payload dict, 유효하지 않으면 None
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None
