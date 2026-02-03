import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LoginPage from '../app/login/page';
import * as authApi from '@/lib/api/auth';

// Mock the auth API module
jest.mock('@/lib/api/auth', () => ({
  login: jest.fn(),
  ApiError: class ApiError extends Error {
    constructor(message: string, public status: number, public data?: unknown) {
      super(message);
      this.name = 'ApiError';
    }
  },
}));

describe('LoginPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render login page title', () => {
      render(<LoginPage />);
      expect(screen.getByRole('heading', { name: '로그인' })).toBeInTheDocument();
    });

    it('should render email input field', () => {
      render(<LoginPage />);
      const emailInput = screen.getByLabelText('이메일');
      expect(emailInput).toBeInTheDocument();
      expect(emailInput).toHaveAttribute('type', 'email');
      expect(emailInput).toHaveAttribute('required');
    });

    it('should render password input field', () => {
      render(<LoginPage />);
      const passwordInput = screen.getByLabelText('비밀번호');
      expect(passwordInput).toBeInTheDocument();
      expect(passwordInput).toHaveAttribute('type', 'password');
      expect(passwordInput).toHaveAttribute('required');
    });

    it('should render login button', () => {
      render(<LoginPage />);
      const loginButton = screen.getByRole('button', { name: '로그인' });
      expect(loginButton).toBeInTheDocument();
      expect(loginButton).toHaveAttribute('type', 'submit');
    });

    it('should render register link', () => {
      render(<LoginPage />);
      const registerLink = screen.getByRole('link', { name: '회원가입' });
      expect(registerLink).toBeInTheDocument();
      expect(registerLink).toHaveAttribute('href', '/register');
    });

    it('should render description text', () => {
      render(<LoginPage />);
      expect(screen.getByText('계정에 로그인하세요')).toBeInTheDocument();
      expect(screen.getByText(/계정이 없으신가요\?/)).toBeInTheDocument();
    });
  });

  describe('Form Input', () => {
    it('should allow typing in email field', () => {
      render(<LoginPage />);
      const emailInput = screen.getByLabelText('이메일') as HTMLInputElement;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });

      expect(emailInput.value).toBe('test@example.com');
    });

    it('should allow typing in password field', () => {
      render(<LoginPage />);
      const passwordInput = screen.getByLabelText('비밀번호') as HTMLInputElement;

      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      expect(passwordInput.value).toBe('password123');
    });

    it('should allow typing in both fields', () => {
      render(<LoginPage />);
      const emailInput = screen.getByLabelText('이메일') as HTMLInputElement;
      const passwordInput = screen.getByLabelText('비밀번호') as HTMLInputElement;

      fireEvent.change(emailInput, { target: { value: 'user@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'mypassword' } });

      expect(emailInput.value).toBe('user@test.com');
      expect(passwordInput.value).toBe('mypassword');
    });
  });

  describe('Form Submission', () => {
    it('should call login API on form submission', async () => {
      const mockLogin = authApi.login as jest.MockedFunction<typeof authApi.login>;
      mockLogin.mockResolvedValueOnce({
        access_token: 'test-token',
        token_type: 'bearer',
      });

      render(<LoginPage />);

      const emailInput = screen.getByLabelText('이메일');
      const passwordInput = screen.getByLabelText('비밀번호');
      const loginButton = screen.getByRole('button', { name: '로그인' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(loginButton);

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password123',
        });
      });
    });

    it('should display loading state during submission', async () => {
      const mockLogin = authApi.login as jest.MockedFunction<typeof authApi.login>;
      mockLogin.mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<LoginPage />);

      const emailInput = screen.getByLabelText('이메일');
      const passwordInput = screen.getByLabelText('비밀번호');
      const loginButton = screen.getByRole('button', { name: '로그인' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(loginButton);

      await waitFor(() => {
        expect(screen.getByText('로그인 중...')).toBeInTheDocument();
      });
    });

    it('should display error message on API error', async () => {
      const mockLogin = authApi.login as jest.MockedFunction<typeof authApi.login>;
      mockLogin.mockRejectedValueOnce(new authApi.ApiError('이메일 또는 비밀번호가 올바르지 않습니다.', 401));

      render(<LoginPage />);

      const emailInput = screen.getByLabelText('이메일');
      const passwordInput = screen.getByLabelText('비밀번호');
      const loginButton = screen.getByRole('button', { name: '로그인' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.click(loginButton);

      await waitFor(() => {
        expect(screen.getByText('이메일 또는 비밀번호가 올바르지 않습니다.')).toBeInTheDocument();
      });
    });

    it('should display generic error message on unknown error', async () => {
      const mockLogin = authApi.login as jest.MockedFunction<typeof authApi.login>;
      mockLogin.mockRejectedValueOnce(new Error('Network error'));

      render(<LoginPage />);

      const emailInput = screen.getByLabelText('이메일');
      const passwordInput = screen.getByLabelText('비밀번호');
      const loginButton = screen.getByRole('button', { name: '로그인' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(loginButton);

      await waitFor(() => {
        expect(screen.getByText('로그인 중 오류가 발생했습니다.')).toBeInTheDocument();
      });
    });

    it('should store token in localStorage on successful login', async () => {
      const mockLogin = authApi.login as jest.MockedFunction<typeof authApi.login>;
      mockLogin.mockResolvedValueOnce({
        access_token: 'test-token-123',
        token_type: 'bearer',
      });

      render(<LoginPage />);

      const emailInput = screen.getByLabelText('이메일');
      const passwordInput = screen.getByLabelText('비밀번호');
      const loginButton = screen.getByRole('button', { name: '로그인' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(loginButton);

      await waitFor(() => {
        expect(window.localStorage.setItem).toHaveBeenCalledWith('access_token', 'test-token-123');
      });
    });
  });

  describe('Input Field Placeholders', () => {
    it('should have correct placeholder for email input', () => {
      render(<LoginPage />);
      const emailInput = screen.getByPlaceholderText('example@email.com');
      expect(emailInput).toBeInTheDocument();
    });

    it('should have correct placeholder for password input', () => {
      render(<LoginPage />);
      const passwordInput = screen.getByPlaceholderText('비밀번호를 입력하세요');
      expect(passwordInput).toBeInTheDocument();
    });
  });
});
