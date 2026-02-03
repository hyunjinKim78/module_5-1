// 인증 API 타입 정의
export interface UserCreate {
  email: string;
  password: string;
  username: string;
}

export interface UserLogin {
  email: string;
  password: string;
}

export interface UserResponse {
  id: number;
  email: string;
  username: string;
  created_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

// API 에러 클래스
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// 공통 응답 처리 함수
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      errorData.detail || 'API 호출 실패',
      response.status,
      errorData
    );
  }
  return response.json();
}

/**
 * 회원가입
 * POST /api/auth/register
 */
export async function register(data: UserCreate): Promise<UserResponse> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  return handleResponse<UserResponse>(response);
}

/**
 * 로그인
 * POST /api/auth/login
 */
export async function login(data: UserLogin): Promise<Token> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  return handleResponse<Token>(response);
}

/**
 * 현재 사용자 정보 조회
 * GET /api/auth/me
 * Authorization: Bearer {token}
 */
export async function getMe(token: string): Promise<UserResponse> {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  return handleResponse<UserResponse>(response);
}
