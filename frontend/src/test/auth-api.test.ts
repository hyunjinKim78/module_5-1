import { login, register, getMe, ApiError } from '@/lib/api/auth';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('Auth API Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should call fetch with correct parameters', async () => {
      const mockResponse = {
        access_token: 'test-token-123',
        token_type: 'bearer',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await login({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(mockFetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123',
        }),
      });
      expect(result).toEqual(mockResponse);
    });

    it('should return token on successful login', async () => {
      const mockResponse = {
        access_token: 'jwt-token-abc',
        token_type: 'bearer',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await login({
        email: 'user@test.com',
        password: 'mypassword',
      });

      expect(result.access_token).toBe('jwt-token-abc');
      expect(result.token_type).toBe('bearer');
    });

    it('should throw ApiError on 401 unauthorized', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ detail: '이메일 또는 비밀번호가 올바르지 않습니다.' }),
      });

      await expect(login({
        email: 'test@example.com',
        password: 'wrongpassword',
      })).rejects.toThrow(ApiError);

      await expect(login({
        email: 'test@example.com',
        password: 'wrongpassword',
      })).rejects.toThrow('이메일 또는 비밀번호가 올바르지 않습니다.');
    });

    it('should throw ApiError with status code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ detail: 'Unauthorized' }),
      });

      try {
        await login({
          email: 'test@example.com',
          password: 'wrongpassword',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(401);
      }
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(login({
        email: 'test@example.com',
        password: 'password123',
      })).rejects.toThrow('Network error');
    });
  });

  describe('register', () => {
    it('should call fetch with correct parameters', async () => {
      const mockResponse = {
        id: 1,
        email: 'newuser@example.com',
        username: 'newuser',
        created_at: '2024-01-01T00:00:00Z',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await register({
        email: 'newuser@example.com',
        password: 'password123',
        username: 'newuser',
      });

      expect(mockFetch).toHaveBeenCalledWith('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'newuser@example.com',
          password: 'password123',
          username: 'newuser',
        }),
      });
      expect(result).toEqual(mockResponse);
    });

    it('should return user data on successful registration', async () => {
      const mockResponse = {
        id: 5,
        email: 'test@example.com',
        username: 'testuser',
        created_at: '2024-06-15T10:30:00Z',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await register({
        email: 'test@example.com',
        password: 'securepass',
        username: 'testuser',
      });

      expect(result.id).toBe(5);
      expect(result.email).toBe('test@example.com');
      expect(result.username).toBe('testuser');
      expect(result.created_at).toBe('2024-06-15T10:30:00Z');
    });

    it('should throw ApiError on 400 bad request (duplicate email)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ detail: '이미 등록된 이메일입니다.' }),
      });

      await expect(register({
        email: 'existing@example.com',
        password: 'password123',
        username: 'existinguser',
      })).rejects.toThrow(ApiError);

      await expect(register({
        email: 'existing@example.com',
        password: 'password123',
        username: 'existinguser',
      })).rejects.toThrow('이미 등록된 이메일입니다.');
    });

    it('should throw ApiError with status code on validation error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 422,
        json: () => Promise.resolve({ detail: 'Validation error' }),
      });

      try {
        await register({
          email: 'invalid-email',
          password: '123',
          username: '',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(422);
      }
    });

    it('should handle server errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ detail: '서버 오류가 발생했습니다.' }),
      });

      await expect(register({
        email: 'test@example.com',
        password: 'password123',
        username: 'testuser',
      })).rejects.toThrow('서버 오류가 발생했습니다.');
    });
  });

  describe('getMe', () => {
    it('should call fetch with correct parameters including Authorization header', async () => {
      const mockResponse = {
        id: 1,
        email: 'user@example.com',
        username: 'currentuser',
        created_at: '2024-01-01T00:00:00Z',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await getMe('test-token-123');

      expect(mockFetch).toHaveBeenCalledWith('/api/auth/me', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-token-123',
        },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should return current user data on success', async () => {
      const mockResponse = {
        id: 10,
        email: 'myemail@test.com',
        username: 'myusername',
        created_at: '2024-03-20T15:45:00Z',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await getMe('valid-jwt-token');

      expect(result.id).toBe(10);
      expect(result.email).toBe('myemail@test.com');
      expect(result.username).toBe('myusername');
    });

    it('should throw ApiError on 401 unauthorized (invalid token)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ detail: '인증이 필요합니다.' }),
      });

      await expect(getMe('invalid-token')).rejects.toThrow(ApiError);
      await expect(getMe('invalid-token')).rejects.toThrow('인증이 필요합니다.');
    });

    it('should throw ApiError on 401 unauthorized (expired token)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ detail: '토큰이 만료되었습니다.' }),
      });

      try {
        await getMe('expired-token');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(401);
        expect((error as ApiError).message).toBe('토큰이 만료되었습니다.');
      }
    });

    it('should handle empty token', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ detail: '인증 토큰이 필요합니다.' }),
      });

      await expect(getMe('')).rejects.toThrow('인증 토큰이 필요합니다.');
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(getMe('valid-token')).rejects.toThrow('Network error');
    });
  });

  describe('ApiError class', () => {
    it('should create ApiError with correct properties', () => {
      const error = new ApiError('Test error message', 404, { detail: 'Not found' });

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(ApiError);
      expect(error.message).toBe('Test error message');
      expect(error.status).toBe(404);
      expect(error.data).toEqual({ detail: 'Not found' });
      expect(error.name).toBe('ApiError');
    });

    it('should work with instanceof check', () => {
      const error = new ApiError('Error', 500);

      expect(error instanceof ApiError).toBe(true);
      expect(error instanceof Error).toBe(true);
    });

    it('should create ApiError without optional data', () => {
      const error = new ApiError('Simple error', 400);

      expect(error.message).toBe('Simple error');
      expect(error.status).toBe(400);
      expect(error.data).toBeUndefined();
    });
  });

  describe('Error handling edge cases', () => {
    it('should handle response with no JSON body', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('No JSON')),
      });

      await expect(login({
        email: 'test@example.com',
        password: 'password123',
      })).rejects.toThrow('API 호출 실패');
    });

    it('should handle response with empty error detail', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({}),
      });

      await expect(register({
        email: 'test@example.com',
        password: 'password123',
        username: 'testuser',
      })).rejects.toThrow('API 호출 실패');
    });
  });
});
