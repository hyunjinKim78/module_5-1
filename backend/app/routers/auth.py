"""인증 관련 API 엔드포인트"""

from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.crud.user import create_user, get_user_by_email, get_user_by_id, get_all_users
from typing import List
from app.schemas.auth import UserCreate, UserLogin, UserResponse, Token
from app.utils.security import hash_password, verify_password
from app.utils.jwt import create_access_token, verify_token
from app.database import get_db

router = APIRouter(prefix="/api/auth", tags=["auth"])
security = HTTPBearer()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """
    회원가입 엔드포인트

    - 이메일 중복 확인
    - 비밀번호 해싱 후 저장
    - 생성된 사용자 정보 반환
    """
    # 이메일 중복 확인
    existing_user = get_user_by_email(db, user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="이미 등록된 이메일입니다."
        )

    # 비밀번호 해싱
    hashed_password = hash_password(user_data.password)

    # 사용자 생성
    new_user = create_user(
        db=db,
        email=user_data.email,
        password_hash=hashed_password,
        username=user_data.username
    )

    return new_user


@router.post("/login", response_model=Token)
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """
    로그인 엔드포인트

    - 이메일로 사용자 조회
    - 비밀번호 검증
    - JWT 토큰 발급
    """
    # 이메일로 사용자 조회
    user = get_user_by_email(db, user_data.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="이메일 또는 비밀번호가 올바르지 않습니다."
        )

    # 비밀번호 검증
    if not verify_password(user_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="이메일 또는 비밀번호가 올바르지 않습니다."
        )

    # JWT 토큰 생성
    access_token = create_access_token(data={"sub": str(user.id)})

    return Token(access_token=access_token)


@router.get("/me", response_model=UserResponse)
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    """
    현재 사용자 정보 조회 엔드포인트

    - Authorization 헤더에서 Bearer 토큰 추출
    - 토큰 검증 후 사용자 정보 반환
    """
    token = credentials.credentials

    # 토큰 검증
    payload = verify_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="유효하지 않은 토큰입니다."
        )

    # 사용자 ID 추출
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="유효하지 않은 토큰입니다."
        )

    # 사용자 조회
    user = get_user_by_id(db, int(user_id))
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다."
        )

    return user


@router.get("/users", response_model=List[UserResponse])
def get_users(db: Session = Depends(get_db)):
    """
    모든 사용자 목록 조회 엔드포인트

    - 등록된 모든 사용자 정보 반환
    """
    users = get_all_users(db)
    return users


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db)):
    """
    특정 사용자 조회 엔드포인트

    - user_id로 사용자 조회
    - 사용자가 존재하지 않으면 404 에러 반환
    """
    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="사용자를 찾을 수 없습니다."
        )
    return user
