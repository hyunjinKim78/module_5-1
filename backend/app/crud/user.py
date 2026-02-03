from sqlalchemy.orm import Session

from app.models.user import User


def create_user(db: Session, email: str, password_hash: str, username: str) -> User:
    """
    새 사용자 생성 및 반환

    Args:
        db: 데이터베이스 세션
        email: 사용자 이메일
        password_hash: 해시된 비밀번호
        username: 사용자 이름

    Returns:
        생성된 User 객체
    """
    db_user = User(
        email=email,
        password_hash=password_hash,
        username=username
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


def get_user_by_email(db: Session, email: str) -> User | None:
    """
    이메일로 사용자 조회

    Args:
        db: 데이터베이스 세션
        email: 조회할 이메일

    Returns:
        User 객체 또는 None (존재하지 않는 경우)
    """
    return db.query(User).filter(User.email == email).first()


def get_user_by_id(db: Session, user_id: int) -> User | None:
    """
    ID로 사용자 조회

    Args:
        db: 데이터베이스 세션
        user_id: 조회할 사용자 ID

    Returns:
        User 객체 또는 None (존재하지 않는 경우)
    """
    return db.query(User).filter(User.id == user_id).first()


def get_all_users(db: Session) -> list[User]:
    """
    모든 사용자 조회

    Args:
        db: 데이터베이스 세션

    Returns:
        User 객체 리스트
    """
    return db.query(User).all()
