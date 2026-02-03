"""
테스트용 DB 설정 및 Fixture 정의
"""
import sys
from pathlib import Path

# backend 폴더를 Python 경로에 추가
backend_path = Path(__file__).parent.parent.parent
sys.path.insert(0, str(backend_path))

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models.user import User


@pytest.fixture(scope="function")
def db_engine():
    """
    테스트용 in-memory SQLite 엔진 생성
    각 테스트 함수마다 새로운 엔진 생성
    """
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def db_session(db_engine):
    """
    테스트용 DB 세션 제공
    각 테스트 후 자동으로 롤백
    """
    Session = sessionmaker(autocommit=False, autoflush=False, bind=db_engine)
    session = Session()

    yield session

    session.rollback()
    session.close()


@pytest.fixture
def sample_user_data():
    """
    테스트용 샘플 사용자 데이터
    """
    return {
        "email": "test@example.com",
        "password_hash": "hashed_password_123",
        "username": "testuser"
    }


@pytest.fixture
def created_user(db_session, sample_user_data):
    """
    DB에 저장된 테스트용 사용자
    """
    from app.crud.user import create_user

    user = create_user(
        db=db_session,
        email=sample_user_data["email"],
        password_hash=sample_user_data["password_hash"],
        username=sample_user_data["username"]
    )
    return user
