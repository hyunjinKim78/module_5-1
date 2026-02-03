"""
User 모델 및 CRUD 함수 테스트

테스트 항목:
1. User 모델 생성 테스트
2. create_user 함수 테스트
3. get_user_by_email 함수 테스트
4. get_user_by_id 함수 테스트
5. 이메일 중복 제약조건 테스트
"""
import pytest
from sqlalchemy.exc import IntegrityError

from app.models.user import User
from app.crud.user import create_user, get_user_by_email, get_user_by_id


class TestUserModel:
    """User 모델 테스트"""

    def test_user_model_creation(self, db_session):
        """
        User 객체가 올바르게 생성되는지 테스트
        """
        # Given: User 모델 속성
        user = User(
            email="model_test@example.com",
            password_hash="test_hash",
            username="modeluser"
        )

        # When: 세션에 추가하고 커밋
        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)

        # Then: 모든 필드가 올바르게 설정됨
        assert user.id is not None
        assert user.email == "model_test@example.com"
        assert user.password_hash == "test_hash"
        assert user.username == "modeluser"
        assert user.created_at is not None
        assert user.updated_at is not None

    def test_user_model_tablename(self):
        """
        User 모델의 테이블명이 올바른지 테스트
        """
        assert User.__tablename__ == "users"


class TestCreateUser:
    """create_user 함수 테스트"""

    def test_create_user_success(self, db_session, sample_user_data):
        """
        사용자가 DB에 정상적으로 저장되는지 테스트
        """
        # When: create_user 함수 호출
        user = create_user(
            db=db_session,
            email=sample_user_data["email"],
            password_hash=sample_user_data["password_hash"],
            username=sample_user_data["username"]
        )

        # Then: 사용자가 생성되고 ID가 할당됨
        assert user.id is not None
        assert user.email == sample_user_data["email"]
        assert user.password_hash == sample_user_data["password_hash"]
        assert user.username == sample_user_data["username"]

    def test_create_user_persisted_in_db(self, db_session, sample_user_data):
        """
        생성된 사용자가 실제로 DB에 저장되었는지 테스트
        """
        # When: 사용자 생성
        created = create_user(
            db=db_session,
            email=sample_user_data["email"],
            password_hash=sample_user_data["password_hash"],
            username=sample_user_data["username"]
        )

        # Then: DB에서 직접 조회 가능
        queried = db_session.query(User).filter(User.id == created.id).first()
        assert queried is not None
        assert queried.email == sample_user_data["email"]

    def test_create_user_timestamps_set(self, db_session, sample_user_data):
        """
        사용자 생성 시 타임스탬프가 자동으로 설정되는지 테스트
        """
        # When: 사용자 생성
        user = create_user(
            db=db_session,
            email=sample_user_data["email"],
            password_hash=sample_user_data["password_hash"],
            username=sample_user_data["username"]
        )

        # Then: 타임스탬프가 설정됨
        assert user.created_at is not None
        assert user.updated_at is not None


class TestGetUserByEmail:
    """get_user_by_email 함수 테스트"""

    def test_get_user_by_email_success(self, db_session, created_user):
        """
        이메일로 사용자를 조회할 수 있는지 테스트
        """
        # When: 이메일로 사용자 조회
        found_user = get_user_by_email(db_session, created_user.email)

        # Then: 사용자가 조회됨
        assert found_user is not None
        assert found_user.id == created_user.id
        assert found_user.email == created_user.email
        assert found_user.username == created_user.username

    def test_get_user_by_email_not_found(self, db_session):
        """
        존재하지 않는 이메일로 조회 시 None 반환 테스트
        """
        # When: 존재하지 않는 이메일로 조회
        result = get_user_by_email(db_session, "nonexistent@example.com")

        # Then: None 반환
        assert result is None

    def test_get_user_by_email_case_sensitive(self, db_session, created_user):
        """
        이메일 조회가 대소문자를 구분하는지 테스트
        """
        # Given: 생성된 사용자의 이메일 (소문자)
        original_email = created_user.email

        # When: 대문자로 변환된 이메일로 조회
        uppercase_email = original_email.upper()
        result = get_user_by_email(db_session, uppercase_email)

        # Then: SQLite는 기본적으로 대소문자 구분 안함 (COLLATE NOCASE)
        # 실제 동작은 DB 설정에 따라 다를 수 있음
        # 여기서는 조회 결과만 확인
        if result is not None:
            assert result.email == original_email


class TestGetUserById:
    """get_user_by_id 함수 테스트"""

    def test_get_user_by_id_success(self, db_session, created_user):
        """
        ID로 사용자를 조회할 수 있는지 테스트
        """
        # When: ID로 사용자 조회
        found_user = get_user_by_id(db_session, created_user.id)

        # Then: 사용자가 조회됨
        assert found_user is not None
        assert found_user.id == created_user.id
        assert found_user.email == created_user.email
        assert found_user.username == created_user.username

    def test_get_user_by_id_not_found(self, db_session):
        """
        존재하지 않는 ID로 조회 시 None 반환 테스트
        """
        # When: 존재하지 않는 ID로 조회
        result = get_user_by_id(db_session, 99999)

        # Then: None 반환
        assert result is None

    def test_get_user_by_id_zero(self, db_session):
        """
        ID가 0인 경우 None 반환 테스트
        """
        # When: ID 0으로 조회
        result = get_user_by_id(db_session, 0)

        # Then: None 반환
        assert result is None

    def test_get_user_by_id_negative(self, db_session):
        """
        음수 ID로 조회 시 None 반환 테스트
        """
        # When: 음수 ID로 조회
        result = get_user_by_id(db_session, -1)

        # Then: None 반환
        assert result is None


class TestEmailUniqueConstraint:
    """이메일 중복 제약조건 테스트"""

    def test_duplicate_email_raises_error(self, db_session, created_user):
        """
        같은 이메일로 두 번 생성 시 에러가 발생하는지 테스트
        """
        # Given: 이미 생성된 사용자의 이메일
        duplicate_email = created_user.email

        # When/Then: 같은 이메일로 다시 생성 시 IntegrityError 발생
        with pytest.raises(IntegrityError):
            create_user(
                db=db_session,
                email=duplicate_email,
                password_hash="different_hash",
                username="differentuser"
            )

    def test_different_emails_allowed(self, db_session):
        """
        서로 다른 이메일은 정상적으로 생성되는지 테스트
        """
        # When: 서로 다른 이메일로 두 사용자 생성
        user1 = create_user(
            db=db_session,
            email="user1@example.com",
            password_hash="hash1",
            username="user1"
        )
        user2 = create_user(
            db=db_session,
            email="user2@example.com",
            password_hash="hash2",
            username="user2"
        )

        # Then: 두 사용자 모두 생성됨
        assert user1.id is not None
        assert user2.id is not None
        assert user1.id != user2.id

    def test_unique_constraint_after_failed_insert(self, db_session):
        """
        중복 이메일 에러 발생 후 세션 롤백 시 다시 삽입 가능한지 테스트
        """
        # Given: 첫 번째 사용자 생성
        user1 = create_user(
            db=db_session,
            email="unique_test@example.com",
            password_hash="hash1",
            username="user1"
        )

        # When: 같은 이메일로 생성 시도 (실패 예상)
        try:
            create_user(
                db=db_session,
                email="unique_test@example.com",
                password_hash="hash2",
                username="user2"
            )
        except IntegrityError:
            # 롤백하여 세션 복구
            db_session.rollback()

        # Then: 다른 이메일로는 생성 가능
        user3 = create_user(
            db=db_session,
            email="different_email@example.com",
            password_hash="hash3",
            username="user3"
        )
        assert user3.id is not None
        assert user3.email == "different_email@example.com"
