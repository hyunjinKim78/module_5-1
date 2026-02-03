from datetime import datetime
from pydantic import BaseModel, Field


class UserCreate(BaseModel):
    """회원가입 요청 스키마"""
    email: str
    password: str = Field(min_length=6)
    username: str


class UserLogin(BaseModel):
    """로그인 요청 스키마"""
    email: str
    password: str


class UserResponse(BaseModel):
    """사용자 정보 응답 스키마"""
    id: int
    email: str
    username: str
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    """JWT 토큰 응답 스키마"""
    access_token: str
    token_type: str = "bearer"
