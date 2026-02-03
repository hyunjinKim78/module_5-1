"""인증 API 엔드포인트 테스트"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db


# 테스트용 인메모리 SQLite DB 설정
TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool  # 인메모리 DB에서 연결 유지를 위해 필요
)
TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    """테스트용 DB 세션 의존성 오버라이드"""
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


# 의존성 오버라이드 적용
app.dependency_overrides[get_db] = override_get_db

# 테스트 클라이언트 생성
client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_db():
    """각 테스트 전에 테이블 생성, 후에 삭제"""
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


# 테스트용 사용자 데이터
TEST_USER = {
    "email": "test@example.com",
    "password": "password123",
    "username": "testuser"
}


class TestRegister:
    """회원가입 테스트"""

    def test_register_success(self):
        """회원가입 성공 테스트"""
        response = client.post("/api/auth/register", json=TEST_USER)

        assert response.status_code == 201
        data = response.json()
        assert data["email"] == TEST_USER["email"]
        assert data["username"] == TEST_USER["username"]
        assert "id" in data
        assert "created_at" in data
        # 비밀번호는 응답에 포함되지 않아야 함
        assert "password" not in data
        assert "password_hash" not in data

    def test_register_duplicate_email(self):
        """이메일 중복 에러 테스트 (400)"""
        # 첫 번째 회원가입
        client.post("/api/auth/register", json=TEST_USER)

        # 동일한 이메일로 두 번째 회원가입 시도
        response = client.post("/api/auth/register", json=TEST_USER)

        assert response.status_code == 400
        assert "이미 등록된 이메일" in response.json()["detail"]


class TestLogin:
    """로그인 테스트"""

    def test_login_success(self):
        """로그인 성공 테스트 - 토큰 반환 확인"""
        # 먼저 회원가입
        client.post("/api/auth/register", json=TEST_USER)

        # 로그인
        login_data = {
            "email": TEST_USER["email"],
            "password": TEST_USER["password"]
        }
        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        # 토큰이 비어있지 않은지 확인
        assert len(data["access_token"]) > 0

    def test_login_wrong_password(self):
        """잘못된 비밀번호 테스트 (401)"""
        # 먼저 회원가입
        client.post("/api/auth/register", json=TEST_USER)

        # 잘못된 비밀번호로 로그인 시도
        login_data = {
            "email": TEST_USER["email"],
            "password": "wrongpassword"
        }
        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 401
        assert "비밀번호가 올바르지 않습니다" in response.json()["detail"]

    def test_login_nonexistent_email(self):
        """존재하지 않는 이메일 테스트 (401)"""
        login_data = {
            "email": "nonexistent@example.com",
            "password": "password123"
        }
        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 401
        assert "비밀번호가 올바르지 않습니다" in response.json()["detail"]


class TestGetMe:
    """현재 사용자 조회 테스트"""

    def _get_access_token(self) -> str:
        """테스트용 액세스 토큰 발급 헬퍼 메서드"""
        # 회원가입
        client.post("/api/auth/register", json=TEST_USER)

        # 로그인하여 토큰 발급
        login_data = {
            "email": TEST_USER["email"],
            "password": TEST_USER["password"]
        }
        response = client.post("/api/auth/login", json=login_data)
        return response.json()["access_token"]

    def test_get_me_success(self):
        """인증된 사용자 조회 테스트"""
        token = self._get_access_token()

        # Authorization 헤더에 토큰을 담아 요청
        headers = {"Authorization": f"Bearer {token}"}
        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["email"] == TEST_USER["email"]
        assert data["username"] == TEST_USER["username"]
        assert "id" in data
        assert "created_at" in data

    def test_get_me_invalid_token(self):
        """유효하지 않은 토큰 테스트 (401)"""
        # 잘못된 토큰으로 요청
        headers = {"Authorization": "Bearer invalid_token_here"}
        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 401
        assert "유효하지 않은 토큰" in response.json()["detail"]

    def test_get_me_no_token(self):
        """토큰 없이 요청 테스트 (401)"""
        response = client.get("/api/auth/me")

        # HTTPBearer는 토큰 없이 요청 시 401 반환
        assert response.status_code == 401

    def test_get_me_malformed_token(self):
        """잘못된 형식의 토큰 테스트"""
        # Bearer 형식이 아닌 토큰
        headers = {"Authorization": "InvalidFormat token123"}
        response = client.get("/api/auth/me", headers=headers)

        # 잘못된 인증 스킴은 401 반환
        assert response.status_code == 401
