# TODO - 로그인 기능 구현

## Feature: 사용자 인증 (Authentication)

### DB (db-agent)
- [ ] User 모델 생성 (`backend/app/models/user.py`)
  - id, email, password_hash, username, created_at, updated_at
- [ ] User CRUD 함수 작성 (`backend/app/crud/user.py`)
  - create_user: 사용자 생성
  - get_user_by_email: 이메일로 사용자 조회
  - get_user_by_id: ID로 사용자 조회

### BE (be-agent)
- [ ] 인증 스키마 정의 (`backend/app/schemas/auth.py`)
  - UserCreate: 회원가입 요청
  - UserLogin: 로그인 요청
  - UserResponse: 사용자 정보 응답
  - Token: JWT 토큰 응답
- [ ] 비밀번호 해싱 유틸리티 (`backend/app/utils/security.py`)
  - hash_password: 비밀번호 해싱
  - verify_password: 비밀번호 검증
- [ ] JWT 토큰 관리 (`backend/app/utils/jwt.py`)
  - create_access_token: 토큰 생성
  - verify_token: 토큰 검증
- [ ] 인증 라우터 생성 (`backend/app/routers/auth.py`)
  - POST /api/auth/register: 회원가입
  - POST /api/auth/login: 로그인
  - GET /api/auth/me: 현재 사용자 정보 조회

### FE (fe-agent)
- [ ] 로그인 페이지 UI (`frontend/src/app/login/page.tsx`)
  - 이메일/비밀번호 입력 폼
  - 로그인 버튼
  - 회원가입 페이지 링크
- [ ] 회원가입 페이지 UI (`frontend/src/app/register/page.tsx`)
  - 이메일/비밀번호/이름 입력 폼
  - 회원가입 버튼
  - 로그인 페이지 링크
- [ ] API 연동 함수 (`frontend/src/lib/api/auth.ts`)
  - login: 로그인 API 호출
  - register: 회원가입 API 호출
  - getMe: 현재 사용자 정보 조회
- [ ] 인증 상태 관리
  - 토큰 저장 (localStorage 또는 cookie)
  - 로그인 상태 확인
  - 로그아웃 처리
