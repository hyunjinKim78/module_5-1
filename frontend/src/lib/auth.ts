/**
 * 인증 상태 관리 유틸리티
 * localStorage를 사용한 토큰 관리 및 인증 상태 확인
 */

// 토큰 저장 키
export const TOKEN_KEY = "access_token";

/**
 * 브라우저 환경인지 확인
 */
function isBrowser(): boolean {
  return typeof window !== "undefined";
}

/**
 * localStorage에서 access_token 가져오기
 * @returns 토큰 문자열 또는 null
 */
export function getToken(): string | null {
  if (!isBrowser()) {
    return null;
  }
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * localStorage에 access_token 저장
 * @param token - 저장할 토큰 문자열
 */
export function setToken(token: string): void {
  if (!isBrowser()) {
    return;
  }
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * localStorage에서 access_token 삭제
 */
export function removeToken(): void {
  if (!isBrowser()) {
    return;
  }
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * 토큰 존재 여부로 로그인 상태 확인
 * @returns 로그인 상태 여부
 */
export function isAuthenticated(): boolean {
  const token = getToken();
  return token !== null && token.length > 0;
}

/**
 * 로그아웃 처리
 * 토큰 삭제 후 로그인 페이지로 리다이렉트
 */
export function logout(): void {
  removeToken();
  if (isBrowser()) {
    window.location.href = "/login";
  }
}
